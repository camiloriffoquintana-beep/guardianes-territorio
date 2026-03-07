import type { ExperienceCategory } from './category'
import type { ExperienceEmotion } from './emotion'

export interface AreaBounds {
  north: number
  south: number
  east: number
  west: number
  centerLat: number
  centerLng: number
}

export interface CategoriesSummary {
  encuentro_ser_vivo: number
  cambio: number
  practica_cuidado: number
  amenaza: number
  momento_especial: number
}

export interface EmotionsSummary {
  conectado: number
  agradecido: number
  preocupado: number
  triste: number
  esperanzado: number
}

export interface Synthesis {
  id: string
  userId?: string
  email?: string
  areaBounds: AreaBounds
  experienceIds: string[]
  experienceCount: number
  categoriesSummary: CategoriesSummary
  emotionsSummary: EmotionsSummary
  resultText: string
  modelVersion: string
  tokensUsed?: number
  createdAt: string
}

export type SynthesisFormat = 'relato' | 'informe' | 'carta' | 'visual'

export interface SynthesisRequest {
  experiences: Array<{
    id: string
    category: ExperienceCategory
    emotion: ExperienceEmotion
    description: string
    temporalityType: string
    temporalityEpoch?: string
    comparisonText?: string
  }>
  area: AreaBounds
  stats: {
    total: number
    byCategory: CategoriesSummary
    byEmotion: EmotionsSummary
  }
  locale: 'es' | 'en'
  format?: SynthesisFormat
}

export interface SynthesisResponse {
  synthesis: string
  id: string
}
