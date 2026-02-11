import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import type { ExperienceCategory } from '../types/category'
import type { ExperienceEmotion } from '../types/emotion'
import {
  AlertCircle,
  AlertTriangle,
  CloudRain,
  Eye,
  Frown,
  HandHeart,
  Heart,
  HeartHandshake,
  Link2,
  Map,
  Plus,
  RefreshCcw,
  Shield,
  Sparkles,
  Sunrise
} from 'lucide-react'

export type AppIconName =
  | 'eye'
  | 'refresh'
  | 'handHeart'
  | 'alertTriangle'
  | 'heart'
  | 'map'
  | 'plus'
  | 'sparkles'
  | 'shield'
  | 'link'
  | 'heartHandshake'
  | 'alertCircle'
  | 'cloudRain'
  | 'sunrise'
  | 'frown'

const ICON_COMPONENTS = {
  eye: Eye,
  refresh: RefreshCcw,
  handHeart: HandHeart,
  alertTriangle: AlertTriangle,
  heart: Heart,
  map: Map,
  plus: Plus,
  sparkles: Sparkles,
  shield: Shield,
  link: Link2,
  heartHandshake: HeartHandshake,
  alertCircle: AlertCircle,
  cloudRain: CloudRain,
  sunrise: Sunrise,
  frown: Frown
} as const

export const experienceIconMap: Record<ExperienceCategory, AppIconName> = {
  encuentro_ser_vivo: 'eye',
  cambio: 'refresh',
  practica_cuidado: 'handHeart',
  amenaza: 'alertTriangle',
  momento_especial: 'heart'
}

export const landingIconMap = {
  community: 'map',
  record: 'plus',
  share: 'sparkles',
  defend: 'shield'
} as const

export const feelingIconMap: Record<ExperienceEmotion, AppIconName> = {
  conectado: 'link',
  agradecido: 'heartHandshake',
  preocupado: 'alertCircle',
  triste: 'frown',
  esperanzado: 'sunrise'
}

interface AppIconProps {
  name: AppIconName
  size?: number
  className?: string
  strokeWidth?: number
  ariaHidden?: boolean
}

export function AppIcon({ name, size = 22, className, strokeWidth = 2, ariaHidden = true }: AppIconProps) {
  const IconComponent = ICON_COMPONENTS[name]
  if (!IconComponent) return null

  return createElement(IconComponent, {
    size,
    strokeWidth,
    className,
    'aria-hidden': ariaHidden
  })
}

export function renderIconSvg(name: AppIconName, size = 24, strokeWidth = 2): string {
  const IconComponent = ICON_COMPONENTS[name]
  if (!IconComponent) return ''
  return renderToStaticMarkup(createElement(IconComponent, { size, strokeWidth }))
}
