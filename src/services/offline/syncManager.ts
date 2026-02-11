import { db } from './db'
import { getAllPendingItems, removeSyncItem, incrementRetryCount } from './syncQueue'
import { supabase } from '../supabase/client'
import { uploadPhoto } from '../supabase/storage'

const MAX_RETRIES = 3
const SYNC_BATCH_SIZE = 5

export interface SyncResult {
  success: number
  failed: number
  errors: Array<{ localId: string; error: string }>
}

let isSyncing = false

export async function processSyncQueue(): Promise<SyncResult> {
  if (isSyncing) {
    return { success: 0, failed: 0, errors: [] }
  }

  isSyncing = true
  const result: SyncResult = { success: 0, failed: 0, errors: [] }

  try {
    const pendingItems = await getAllPendingItems()
    const batch = pendingItems.slice(0, SYNC_BATCH_SIZE)

    for (const item of batch) {
      if (item.retryCount >= MAX_RETRIES) {
        continue
      }

      try {
        switch (item.operation) {
          case 'CREATE':
            await syncCreateExperience(item.localId)
            break
          case 'UPDATE':
            await syncUpdateExperience(item.localId, item.data)
            break
          case 'DELETE':
            await syncDeleteExperience(item.localId)
            break
        }

        if (item.id) {
          await removeSyncItem(item.id)
        }
        result.success++
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        if (item.id) {
          await incrementRetryCount(item.id, errorMessage)
        }
        result.failed++
        result.errors.push({ localId: item.localId, error: errorMessage })
      }
    }
  } finally {
    isSyncing = false
  }

  return result
}

async function syncCreateExperience(localId: string): Promise<void> {
  const experience = await db.experiences.get(localId)
  if (!experience) {
    throw new Error('Experience not found')
  }

  const photo = await db.photos.get(localId)
  let photoUrl: string | undefined

  if (photo?.blob) {
    photoUrl = await uploadPhoto(photo.blob, experience.userId, localId)
    await db.photos.update(localId, { uploadedUrl: photoUrl })
  }

  const { data, error } = await supabase
    .from('experiences')
    .insert({
      user_id: experience.userId,
      description: experience.description,
      category: experience.category,
      emotion: experience.emotion,
      temporality_type: experience.temporalityType,
      temporality_date: experience.temporalityDate,
      temporality_epoch: experience.temporalityEpoch,
      comparison_text: experience.comparisonText,
      latitude: experience.latitude,
      longitude: experience.longitude,
      location_name: experience.locationName,
      photo_url: photoUrl,
      local_id: localId,
      is_public: experience.isPublic,
      created_at: experience.createdAt
    })
    .select('id')
    .single()

  if (error) {
    throw new Error(error.message)
  }

  await db.experiences.update(localId, {
    serverId: data.id,
    photoUrl,
    syncStatus: 'synced',
    syncError: undefined
  })
}

async function syncUpdateExperience(
  localId: string,
  updates: Record<string, unknown>
): Promise<void> {
  const experience = await db.experiences.get(localId)
  if (!experience?.serverId) {
    throw new Error('Experience not synced yet')
  }

  const { error } = await supabase
    .from('experiences')
    .update({
      description: updates.description as string,
      category: updates.category as string,
      emotion: updates.emotion as string,
      updated_at: new Date().toISOString()
    })
    .eq('id', experience.serverId)

  if (error) {
    throw new Error(error.message)
  }

  await db.experiences.update(localId, {
    syncStatus: 'synced',
    syncError: undefined
  })
}

async function syncDeleteExperience(localId: string): Promise<void> {
  const experience = await db.experiences.get(localId)
  if (!experience?.serverId) {
    await db.experiences.delete(localId)
    await db.photos.delete(localId)
    return
  }

  const { error } = await supabase
    .from('experiences')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', experience.serverId)

  if (error) {
    throw new Error(error.message)
  }

  await db.experiences.delete(localId)
  await db.photos.delete(localId)
}

export function isSyncInProgress(): boolean {
  return isSyncing
}

export async function forceSyncAll(): Promise<SyncResult> {
  const totalResult: SyncResult = { success: 0, failed: 0, errors: [] }

  let hasMore = true
  while (hasMore) {
    const result = await processSyncQueue()
    totalResult.success += result.success
    totalResult.failed += result.failed
    totalResult.errors.push(...result.errors)

    const remaining = await getAllPendingItems()
    hasMore = remaining.length > 0 && result.success > 0
  }

  return totalResult
}
