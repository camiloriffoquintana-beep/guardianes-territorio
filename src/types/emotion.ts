export type ExperienceEmotion =
  | 'conectado'
  | 'agradecido'
  | 'preocupado'
  | 'triste'
  | 'esperanzado'

export interface EmotionConfig {
  id: ExperienceEmotion
  label: string
  labelEn: string
  icon: string
  haloEffect: 'soft' | 'warm' | 'dim' | 'none' | 'bright'
  pulseSpeed: 'slow' | 'normal' | 'none'
  glowColor: string
  description: string
  descriptionEn: string
}

export const EMOTIONS: Record<ExperienceEmotion, EmotionConfig> = {
  conectado: {
    id: 'conectado',
    label: 'Conectado',
    labelEn: 'Connected',
    icon: 'leaf',
    haloEffect: 'soft',
    pulseSpeed: 'slow',
    glowColor: 'rgba(76, 175, 80, 0.4)',
    description: 'Me sentí parte de la naturaleza',
    descriptionEn: 'I felt part of nature'
  },
  agradecido: {
    id: 'agradecido',
    label: 'Agradecido',
    labelEn: 'Grateful',
    icon: 'pray',
    haloEffect: 'warm',
    pulseSpeed: 'normal',
    glowColor: 'rgba(255, 183, 77, 0.5)',
    description: 'Reconozco lo que el lugar me da',
    descriptionEn: 'I recognize what the place gives me'
  },
  preocupado: {
    id: 'preocupado',
    label: 'Preocupado',
    labelEn: 'Worried',
    icon: 'frown',
    haloEffect: 'dim',
    pulseSpeed: 'none',
    glowColor: 'rgba(100, 181, 246, 0.3)',
    description: 'Veo amenazas o cambios negativos',
    descriptionEn: 'I see threats or negative changes'
  },
  triste: {
    id: 'triste',
    label: 'Triste',
    labelEn: 'Sad',
    icon: 'tear',
    haloEffect: 'none',
    pulseSpeed: 'none',
    glowColor: 'rgba(121, 134, 203, 0.2)',
    description: 'Siento pérdida, destrucción, nostalgia',
    descriptionEn: 'I feel loss, destruction, nostalgia'
  },
  esperanzado: {
    id: 'esperanzado',
    label: 'Esperanzado',
    labelEn: 'Hopeful',
    icon: 'sparkle',
    haloEffect: 'bright',
    pulseSpeed: 'normal',
    glowColor: 'rgba(174, 213, 129, 0.5)',
    description: 'Veo recuperación o acción colectiva',
    descriptionEn: 'I see recovery or collective action'
  }
}
