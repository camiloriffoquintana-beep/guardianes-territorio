import { useState, useCallback } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { db, type LocalExperienceRecord } from '../services/offline/db'
import { addToSyncQueue } from '../services/offline/syncQueue'
import { fetchExperiences, fetchExperiencesInBounds } from '../services/supabase/experiences'
import type { Experience, ExperienceInput, ExperienceFilters, LocalExperience, SourceType } from '../types/experience'
import { notifySavedLocal } from '../store/notificationActions'

export interface UseExperiencesReturn {
  experiences: LocalExperience[]
  isLoading: boolean
  error: string | null
  createExperience: (input: ExperienceInput, userId: string | null, apodo?: string, sourceType?: SourceType, deviceHash?: string) => Promise<string>
  loadExperiences: (filters?: ExperienceFilters) => Promise<void>
  loadExperiencesInBounds: (north: number, south: number, east: number, west: number) => Promise<void>
  getExperienceById: (localId: string) => Promise<LocalExperience | null>
  deleteExperience: (localId: string) => Promise<void>
  clearError: () => void
}

export function useExperiences(): UseExperiencesReturn {
  const [experiences, setExperiences] = useState<LocalExperience[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const createExperience = useCallback(async (
    input: ExperienceInput,
    userId: string | null,
    apodo?: string,
    sourceType?: SourceType,
    deviceHash?: string
  ): Promise<string> => {
    const localId = uuidv4()
    const now = new Date().toISOString()

    const record: LocalExperienceRecord = {
      localId,
      userId,
      sessionId: input.sessionId,
      apodo,
      sourceType: sourceType ?? (userId ? 'registered' : 'anonymous'),
      deviceHash,
      description: input.description,
      category: input.category,
      emotion: input.emotion,
      captureMode: input.captureMode ?? 'point',
      walkId: input.walkId,
      walkStep: input.walkStep,
      recordType: input.recordType ?? 'community',
      narrativeObservation: input.narrativeObservation,
      narrativeImportance: input.narrativeImportance,
      validationStatus: input.validationStatus ?? 'new',
      validationNote: input.validationNote,
      temporalityType: input.temporalityType,
      temporalityDate: input.temporalityDate?.toISOString().split('T')[0],
      temporalityEpoch: input.temporalityEpoch,
      comparisonText: input.comparisonText,
      latitude: input.latitude,
      longitude: input.longitude,
      locationName: input.locationName,
      isPublic: input.isPublic ?? true,
      syncStatus: 'pending',
      createdAt: now,
      updatedAt: now
    }

    await db.experiences.add(record)

    if (input.photo) {
      await db.photos.add({
        localId,
        blob: input.photo instanceof Blob ? input.photo : input.photo,
        mimeType: input.photo.type || 'image/jpeg'
      })
    }

    await addToSyncQueue('CREATE', 'experiences', localId, record as unknown as Record<string, unknown>)
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      notifySavedLocal(localId)
    }

    const localExperience: LocalExperience = {
      ...mapRecordToExperience(record),
      localId,
      syncStatus: 'pending'
    }

    setExperiences(prev => [localExperience, ...prev])

    return localId
  }, [])

  const loadExperiences = useCallback(async (filters?: ExperienceFilters) => {
    setIsLoading(true)
    setError(null)

    try {
      const localRecords = await db.experiences
        .filter(exp => !exp.deletedAt)
        .toArray()

      const localExperiences = localRecords.map(mapRecordToLocalExperience)

      if (navigator.onLine) {
        const { data: remoteExperiences, error: fetchError } = await fetchExperiences(filters)

        if (fetchError) {
          console.warn('Failed to fetch remote experiences:', fetchError)
        } else {
          const merged = mergeExperiences(localExperiences, remoteExperiences)
          setExperiences(merged)
          return
        }
      }

      setExperiences(localExperiences)
    } catch (err) {
      setError('Error al cargar las experiencias')
      console.error('Load experiences error:', err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const loadExperiencesInBounds = useCallback(async (
    north: number,
    south: number,
    east: number,
    west: number
  ) => {
    setIsLoading(true)
    setError(null)

    try {
      const localRecords = await db.experiences
        .filter(exp =>
          !exp.deletedAt &&
          exp.latitude >= south &&
          exp.latitude <= north &&
          exp.longitude >= west &&
          exp.longitude <= east
        )
        .toArray()

      const localExperiences = localRecords.map(mapRecordToLocalExperience)

      if (navigator.onLine) {
        const { data: remoteExperiences, error: fetchError } = await fetchExperiencesInBounds(
          north, south, east, west
        )

        if (!fetchError && remoteExperiences) {
          const merged = mergeExperiences(localExperiences, remoteExperiences)
          setExperiences(merged)
          return
        }
      }

      setExperiences(localExperiences)
    } catch (err) {
      setError('Error al cargar las experiencias del área')
      console.error('Load experiences in bounds error:', err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const getExperienceById = useCallback(async (localId: string): Promise<LocalExperience | null> => {
    const record = await db.experiences.get(localId)
    if (!record) return null
    return mapRecordToLocalExperience(record)
  }, [])

  const deleteExperience = useCallback(async (localId: string) => {
    const now = new Date().toISOString()

    await db.experiences.update(localId, {
      deletedAt: now,
      syncStatus: 'pending'
    })

    await addToSyncQueue('DELETE', 'experiences', localId, { deletedAt: now })

    setExperiences(prev => prev.filter(exp => exp.localId !== localId))
  }, [])

  const clearError = useCallback(() => {
    setError(null)
  }, [])

  return {
    experiences,
    isLoading,
    error,
    createExperience,
    loadExperiences,
    loadExperiencesInBounds,
    getExperienceById,
    deleteExperience,
    clearError
  }
}

function mapRecordToExperience(record: LocalExperienceRecord): Experience {
  return {
    id: record.serverId || record.localId,
    userId: record.userId,
    sessionId: record.sessionId,
    apodo: record.apodo,
    sourceType: record.sourceType,
    description: record.description,
    category: record.category,
    emotion: record.emotion,
    captureMode: record.captureMode,
    walkId: record.walkId,
    walkStep: record.walkStep,
    recordType: record.recordType,
    narrativeObservation: record.narrativeObservation,
    narrativeImportance: record.narrativeImportance,
    validationStatus: record.validationStatus,
    validationNote: record.validationNote,
    temporalityType: record.temporalityType,
    temporalityDate: record.temporalityDate,
    temporalityEpoch: record.temporalityEpoch,
    comparisonText: record.comparisonText,
    latitude: record.latitude,
    longitude: record.longitude,
    locationName: record.locationName,
    photoUrl: record.photoUrl,
    isPublic: record.isPublic,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt
  }
}

function mapRecordToLocalExperience(record: LocalExperienceRecord): LocalExperience {
  return {
    ...mapRecordToExperience(record),
    localId: record.localId,
    serverId: record.serverId,
    syncStatus: record.syncStatus,
    syncError: record.syncError,
    deletedAt: record.deletedAt
  }
}

function mergeExperiences(local: LocalExperience[], remote: Experience[]): LocalExperience[] {
  const merged = new Map<string, LocalExperience>()

  for (const exp of local) {
    merged.set(exp.localId, exp)
    if (exp.serverId) {
      merged.set(exp.serverId, exp)
    }
  }

  for (const exp of remote) {
    if (!merged.has(exp.id)) {
      merged.set(exp.id, {
        ...exp,
        localId: exp.id,
        serverId: exp.id,
        syncStatus: 'synced'
      })
    }
  }

  return Array.from(merged.values())
    .filter((exp, index, self) =>
      self.findIndex(e => e.localId === exp.localId) === index
    )
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}
