import { db } from './db'
import { addToSyncQueue, getAllPendingItems, removeSyncItem, incrementRetryCount } from './syncQueue'
import { supabase } from '../supabase/client'
import { uploadPhoto } from '../supabase/storage'
import { notifySyncError, notifySyncSuccess } from '../../store/notificationActions'
import type { LocalExperienceRecord } from './db'

const MAX_RETRIES = 3
const SYNC_BATCH_SIZE = 5

export interface SyncResult {
  success: number
  failed: number
  errors: Array<{ localId: string; error: string }>
}

let isSyncing = false

function buildExperiencePayload(
  experience: LocalExperienceRecord,
  localId: string,
  photoUrl?: string
) {
  const isAnonymous = !experience.userId

  return {
    user_id: experience.userId ?? null,
    session_id: experience.sessionId ?? null,
    apodo: experience.apodo ?? null,
    source_type: experience.sourceType ?? (isAnonymous ? 'anonymous' : 'registered'),
    device_hash: experience.deviceHash ?? null,
    description: experience.description,
    category: experience.category,
    emotion: experience.emotion,
    capture_mode: experience.captureMode ?? 'point',
    walk_id: experience.walkId ?? null,
    walk_step: experience.walkStep ?? null,
    record_type: experience.recordType ?? 'community',
    narrative_observation: experience.narrativeObservation ?? null,
    narrative_importance: experience.narrativeImportance ?? null,
    validation_status: experience.validationStatus ?? 'new',
    validation_note: experience.validationNote ?? null,
    temporality_type: experience.temporalityType,
    temporality_date: experience.temporalityDate ?? null,
    temporality_epoch: experience.temporalityEpoch ?? null,
    comparison_text: experience.comparisonText ?? null,
    latitude: experience.latitude,
    longitude: experience.longitude,
    location_name: experience.locationName ?? null,
    photo_url: photoUrl ?? experience.photoUrl ?? null,
    local_id: localId,
    is_public: experience.isPublic
  }
}

async function resolvePhotoUrl(experience: LocalExperienceRecord, localId: string): Promise<string | undefined> {
  const photo = await db.photos.get(localId)
  if (!photo?.blob) {
    return experience.photoUrl
  }

  if (photo.uploadedUrl) {
    return photo.uploadedUrl
  }

  const photoUrl = await uploadPhoto(
    photo.blob,
    experience.userId,
    localId
  )

  await db.photos.update(localId, { uploadedUrl: photoUrl })
  return photoUrl
}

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
        // Mark as permanently failed and remove from queue so it stops blocking sync
        await db.experiences.update(item.localId, {
          syncStatus: 'error',
          syncError: item.lastError ?? 'Max retries exceeded'
        })
        if (item.id) await removeSyncItem(item.id)
        notifySyncError(item.localId)
        result.failed++
        continue
      }

      try {
        switch (item.operation) {
          case 'CREATE':
            await syncCreateExperience(item.localId)
            break
          case 'UPDATE':
            await syncUpdateExperience(item.localId)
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
        notifySyncError(item.localId)
      }
    }

    if (result.success > 0) {
      notifySyncSuccess(result.success)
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

  const photoUrl = await resolvePhotoUrl(experience, localId)

  const { data, error } = await supabase
    .from('experiences')
    .insert({
      ...buildExperiencePayload(experience, localId, photoUrl),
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
  localId: string
): Promise<void> {
  const experience = await db.experiences.get(localId)
  if (!experience?.serverId) {
    throw new Error('Experience not synced yet')
  }

  const photoUrl = await resolvePhotoUrl(experience, localId)

  const { error } = await supabase
    .from('experiences')
    .update({
      ...buildExperiencePayload(experience, localId, photoUrl),
      updated_at: new Date().toISOString()
    })
    .eq('id', experience.serverId)

  if (error) {
    throw new Error(error.message)
  }

  await db.experiences.update(localId, {
    photoUrl,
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

export async function retryErroredSyncItems(): Promise<number> {
  const erroredItems = await db.experiences
    .where('syncStatus')
    .equals('error')
    .toArray()

  for (const experience of erroredItems) {
    const operation = experience.deletedAt
      ? 'DELETE'
      : experience.serverId
        ? 'UPDATE'
        : 'CREATE'

    await db.experiences.update(experience.localId, {
      syncStatus: 'pending',
      syncError: undefined
    })

    await addToSyncQueue(operation, 'experiences', experience.localId, {
      retryFromError: true
    })
  }

  return erroredItems.length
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
