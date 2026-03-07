import { supabase } from './client'
import type { Experience, ExperienceFilters } from '../../types/experience'

export async function fetchExperiences(
  filters?: ExperienceFilters
): Promise<{ data: Experience[]; error: Error | null }> {
  let query = supabase
    .from('experiences')
    .select('*')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })

  if (filters?.categories?.length) {
    query = query.in('category', filters.categories)
  }

  if (filters?.emotions?.length) {
    query = query.in('emotion', filters.emotions)
  }

  if (filters?.temporalityTypes?.length) {
    query = query.in('temporality_type', filters.temporalityTypes)
  }

  if (filters?.recordTypes?.length) {
    query = query.in('record_type', filters.recordTypes)
  }

  if (filters?.sessionId) {
    query = query.eq('session_id', filters.sessionId)
  }

  if (filters?.bounds) {
    query = query
      .gte('latitude', filters.bounds.south)
      .lte('latitude', filters.bounds.north)
      .gte('longitude', filters.bounds.west)
      .lte('longitude', filters.bounds.east)
  }

  if (filters?.dateRange) {
    query = query
      .gte('created_at', filters.dateRange.start.toISOString())
      .lte('created_at', filters.dateRange.end.toISOString())
  }

  if (filters?.userId) {
    query = query.eq('user_id', filters.userId)
  }

  if (filters?.isPublic !== undefined) {
    query = query.eq('is_public', filters.isPublic)
  }

  const { data, error } = await query

  if (error) {
    return { data: [], error: new Error(error.message) }
  }

  const experiences: Experience[] = (data ?? []).map(mapDbToExperience)
  return { data: experiences, error: null }
}

export async function fetchExperienceById(
  id: string
): Promise<{ data: Experience | null; error: Error | null }> {
  const { data, error } = await supabase
    .from('experiences')
    .select('*')
    .eq('id', id)
    .is('deleted_at', null)
    .single()

  if (error) {
    return { data: null, error: new Error(error.message) }
  }

  return { data: mapDbToExperience(data), error: null }
}

export async function fetchExperiencesInBounds(
  north: number,
  south: number,
  east: number,
  west: number
): Promise<{ data: Experience[]; error: Error | null }> {
  const { data, error } = await supabase.rpc('get_experiences_in_bounds', {
    min_lat: south,
    max_lat: north,
    min_lng: west,
    max_lng: east
  })

  if (error) {
    return { data: [], error: new Error(error.message) }
  }

  const experiences: Experience[] = (data ?? []).map(mapDbToExperience)
  return { data: experiences, error: null }
}

export async function fetchUserExperiences(
  userId: string
): Promise<{ data: Experience[]; error: Error | null }> {
  return fetchExperiences({ userId })
}

function mapDbToExperience(row: Record<string, unknown>): Experience {
  return {
    id: row.id as string,
    userId: (row.user_id as string | null) ?? null,
    sessionId: row.session_id as string | undefined,
    apodo: row.apodo as string | undefined,
    sourceType: row.source_type as 'anonymous' | 'registered' | undefined,
    description: row.description as string,
    category: row.category as Experience['category'],
    emotion: row.emotion as Experience['emotion'],
    captureMode: row.capture_mode as Experience['captureMode'],
    walkId: row.walk_id as string | undefined,
    walkStep: row.walk_step as number | undefined,
    recordType: row.record_type as Experience['recordType'],
    narrativeObservation: row.narrative_observation as string | undefined,
    narrativeImportance: row.narrative_importance as string | undefined,
    validationStatus: row.validation_status as Experience['validationStatus'],
    validationNote: row.validation_note as string | undefined,
    temporalityType: row.temporality_type as Experience['temporalityType'],
    temporalityDate: row.temporality_date as string | undefined,
    temporalityEpoch: row.temporality_epoch as string | undefined,
    comparisonText: row.comparison_text as string | undefined,
    latitude: row.latitude as number,
    longitude: row.longitude as number,
    locationName: row.location_name as string | undefined,
    photoUrl: row.photo_url as string | undefined,
    isPublic: row.is_public as boolean,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string
  }
}
