import Dexie, { type Table } from 'dexie'
import type { ExperienceCategory } from '../../types/category'
import type { ExperienceEmotion } from '../../types/emotion'
import type { TemporalityType } from '../../types/temporality'
import type { CaptureMode, SyncStatus, ValidationStatus } from '../../types/experience'

export interface LocalExperienceRecord {
  localId: string
  serverId?: string
  userId: string
  description: string
  category: ExperienceCategory
  emotion: ExperienceEmotion
  captureMode?: CaptureMode
  walkId?: string
  walkStep?: number
  narrativeObservation?: string
  narrativeImportance?: string
  validationStatus?: ValidationStatus
  validationNote?: string
  temporalityType: TemporalityType
  temporalityDate?: string
  temporalityEpoch?: string
  comparisonText?: string
  latitude: number
  longitude: number
  locationName?: string
  photoUrl?: string
  isPublic: boolean
  syncStatus: SyncStatus
  syncError?: string
  createdAt: string
  updatedAt: string
  deletedAt?: string
}

export interface LocalPhotoRecord {
  localId: string
  blob: Blob
  mimeType: string
  uploadedUrl?: string
}

export interface SyncQueueItem {
  id?: number
  operation: 'CREATE' | 'UPDATE' | 'DELETE'
  table: 'experiences'
  localId: string
  data: Record<string, unknown>
  createdAt: string
  retryCount: number
  lastError?: string
}

export interface LocalSynthesisRecord {
  id: string
  localId: string
  userId?: string
  email?: string
  areaBounds: string
  experienceIds: string
  experienceCount: number
  categoriesSummary: string
  emotionsSummary: string
  resultText: string
  modelVersion: string
  tokensUsed?: number
  createdAt: string
}

export interface UserSettingsRecord {
  key: string
  value: string
}

class GuardianesDatabase extends Dexie {
  experiences!: Table<LocalExperienceRecord, string>
  photos!: Table<LocalPhotoRecord, string>
  syncQueue!: Table<SyncQueueItem, number>
  syntheses!: Table<LocalSynthesisRecord, string>
  settings!: Table<UserSettingsRecord, string>

  constructor() {
    super('GuardianesTerritorioDb')

    this.version(1).stores({
      experiences: 'localId, serverId, userId, category, emotion, temporalityType, syncStatus, createdAt, [latitude+longitude]',
      photos: 'localId',
      syncQueue: '++id, operation, localId, createdAt, retryCount',
      syntheses: 'id, localId, userId, createdAt',
      settings: 'key'
    })

    this.version(2).stores({
      experiences: 'localId, serverId, userId, category, emotion, temporalityType, captureMode, walkId, validationStatus, syncStatus, createdAt, [latitude+longitude]',
      photos: 'localId',
      syncQueue: '++id, operation, localId, createdAt, retryCount',
      syntheses: 'id, localId, userId, createdAt',
      settings: 'key'
    }).upgrade((tx) => tx.table('experiences').toCollection().modify((record: LocalExperienceRecord) => {
      // Backfill defaults for existing local records after schema upgrade.
      if (!record.captureMode) record.captureMode = 'point'
      if (!record.validationStatus) record.validationStatus = 'new'
    }))
  }
}

export const db = new GuardianesDatabase()

export async function clearAllData(): Promise<void> {
  await db.experiences.clear()
  await db.photos.clear()
  await db.syncQueue.clear()
  await db.syntheses.clear()
  await db.settings.clear()
}

export async function getExperienceWithPhoto(localId: string): Promise<{
  experience: LocalExperienceRecord | undefined
  photo: LocalPhotoRecord | undefined
}> {
  const [experience, photo] = await Promise.all([
    db.experiences.get(localId),
    db.photos.get(localId)
  ])
  return { experience, photo }
}

export async function getPendingSyncCount(): Promise<number> {
  return db.syncQueue.count()
}

export async function getExperiencesByBounds(
  north: number,
  south: number,
  east: number,
  west: number
): Promise<LocalExperienceRecord[]> {
  return db.experiences
    .filter(exp =>
      exp.latitude >= south &&
      exp.latitude <= north &&
      exp.longitude >= west &&
      exp.longitude <= east &&
      !exp.deletedAt
    )
    .toArray()
}
