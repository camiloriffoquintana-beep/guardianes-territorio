import { CATEGORIES, type ExperienceCategory } from '../types/category'
import { EMOTIONS, type ExperienceEmotion } from '../types/emotion'
import { TEMPORALITIES, type TemporalityType } from '../types/temporality'

export function getCategoryColor(category: ExperienceCategory): string {
  return CATEGORIES[category]?.color ?? '#888888'
}

export function getEmotionGlow(emotion: ExperienceEmotion): string {
  return EMOTIONS[emotion]?.glowColor ?? 'rgba(128, 128, 128, 0.3)'
}

export function getTemporalityOpacity(temporality: TemporalityType): number {
  return TEMPORALITIES[temporality]?.opacity ?? 1.0
}

export function shouldShowPulse(temporality: TemporalityType, emotion: ExperienceEmotion): boolean {
  const temporalityConfig = TEMPORALITIES[temporality]
  const emotionConfig = EMOTIONS[emotion]

  if (!temporalityConfig?.showPulse) return false
  return emotionConfig?.pulseSpeed !== 'none'
}

export function getPulseSpeed(emotion: ExperienceEmotion): string {
  const speed = EMOTIONS[emotion]?.pulseSpeed
  switch (speed) {
    case 'slow':
      return '3s'
    case 'normal':
      return '2s'
    default:
      return '0s'
  }
}

export function getMarkerStyles(
  category: ExperienceCategory,
  emotion: ExperienceEmotion,
  temporality: TemporalityType
): {
  backgroundColor: string
  boxShadow: string
  opacity: number
  animationDuration: string
} {
  const color = getCategoryColor(category)
  const glow = getEmotionGlow(emotion)
  const opacity = getTemporalityOpacity(temporality)
  const showPulse = shouldShowPulse(temporality, emotion)
  const pulseSpeed = getPulseSpeed(emotion)

  return {
    backgroundColor: color,
    boxShadow: `0 0 12px 4px ${glow}`,
    opacity,
    animationDuration: showPulse ? pulseSpeed : '0s'
  }
}

export const THEME_COLORS = {
  primary: '#2D5016',
  secondary: '#4A7C23',
  background: '#F5F5DC',
  surface: '#FFFFFF',
  textPrimary: '#1A1A1A',
  textSecondary: '#666666',
  error: '#EF5350',
  warning: '#FFA726',
  success: '#66BB6A',
  info: '#42A5F5'
}
