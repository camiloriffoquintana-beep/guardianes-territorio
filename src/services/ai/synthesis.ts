import { supabase } from '../supabase/client'
import type { SynthesisRequest, SynthesisResponse, AreaBounds, CategoriesSummary, EmotionsSummary } from '../../types/synthesis'
import type { Experience } from '../../types/experience'

export async function generateSynthesis(
  request: SynthesisRequest
): Promise<SynthesisResponse> {
  const { data, error } = await supabase.functions.invoke('synthesize', {
    body: request
  })

  if (error) {
    throw new Error(`Synthesis failed: ${error.message}`)
  }

  return data as SynthesisResponse
}

export function prepareExperiencesForSynthesis(experiences: Experience[]): SynthesisRequest['experiences'] {
  return experiences.map(exp => ({
    id: exp.id,
    category: exp.category,
    emotion: exp.emotion,
    description: exp.description,
    temporalityType: exp.temporalityType,
    temporalityEpoch: exp.temporalityEpoch,
    comparisonText: exp.comparisonText
  }))
}

export function calculateStats(experiences: Experience[]): {
  total: number
  byCategory: CategoriesSummary
  byEmotion: EmotionsSummary
} {
  const byCategory: CategoriesSummary = {
    encuentro_ser_vivo: 0,
    cambio: 0,
    practica_cuidado: 0,
    amenaza: 0,
    momento_especial: 0
  }

  const byEmotion: EmotionsSummary = {
    conectado: 0,
    agradecido: 0,
    preocupado: 0,
    triste: 0,
    esperanzado: 0
  }

  for (const exp of experiences) {
    byCategory[exp.category]++
    byEmotion[exp.emotion]++
  }

  return {
    total: experiences.length,
    byCategory,
    byEmotion
  }
}

export function calculateAreaBounds(experiences: Experience[]): AreaBounds {
  if (experiences.length === 0) {
    throw new Error('No experiences provided')
  }

  let north = -90
  let south = 90
  let east = -180
  let west = 180

  for (const exp of experiences) {
    if (exp.latitude > north) north = exp.latitude
    if (exp.latitude < south) south = exp.latitude
    if (exp.longitude > east) east = exp.longitude
    if (exp.longitude < west) west = exp.longitude
  }

  return {
    north,
    south,
    east,
    west,
    centerLat: (north + south) / 2,
    centerLng: (east + west) / 2
  }
}

export async function checkRateLimit(
  userId?: string,
  email?: string
): Promise<{ allowed: boolean; remaining: number }> {
  const { data, error } = await supabase.rpc('get_remaining_synthesis_requests', {
    p_user_id: userId ?? null,
    p_email: email ?? null
  })

  if (error) {
    console.error('Rate limit check failed:', error)
    return { allowed: true, remaining: 0 }
  }

  return {
    allowed: (data as number) > 0,
    remaining: data as number
  }
}
