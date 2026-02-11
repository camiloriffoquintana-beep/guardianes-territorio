import type { ExperienceCategory } from './category'
import type { ExperienceEmotion } from './emotion'
import type { TemporalityType } from './temporality'

export type CaptureMode = 'point' | 'walk'
export type ValidationStatus = 'new' | 'reviewed' | 'validated'

export interface Experience {
  id: string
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
  createdAt: string
  updatedAt: string
}

export interface LocalExperience extends Experience {
  localId: string
  serverId?: string
  photoBlob?: Blob
  syncStatus: SyncStatus
  syncError?: string
  deletedAt?: string
}

export type SyncStatus = 'pending' | 'syncing' | 'synced' | 'error' | 'local-only'

export interface ExperienceInput {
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
  temporalityDate?: Date
  temporalityEpoch?: string
  comparisonText?: string
  latitude: number
  longitude: number
  locationName?: string
  photo?: File | Blob
  isPublic?: boolean
}

export interface ExperienceFilters {
  categories?: ExperienceCategory[]
  emotions?: ExperienceEmotion[]
  temporalityTypes?: TemporalityType[]
  dateRange?: {
    start: Date
    end: Date
  }
  bounds?: {
    north: number
    south: number
    east: number
    west: number
  }
  userId?: string
  isPublic?: boolean
}
