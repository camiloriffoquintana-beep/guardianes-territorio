import type { ExperienceCategory } from '../../../types/category'
import { NODE_VISUAL } from '../../../config/nodeVisual'
import { experienceIconMap, renderIconSvg } from '../../../ui/icons'

// Iconos lucide por categoria (consistentes con UI)
const NODE_ICON_SVGS: Record<ExperienceCategory, string> = {
  encuentro_ser_vivo: renderIconSvg(experienceIconMap.encuentro_ser_vivo, 24, 2),
  cambio: renderIconSvg(experienceIconMap.cambio, 24, 2),
  practica_cuidado: renderIconSvg(experienceIconMap.practica_cuidado, 24, 2),
  amenaza: renderIconSvg(experienceIconMap.amenaza, 24, 2),
  momento_especial: renderIconSvg(experienceIconMap.momento_especial, 24, 2)
}

const ICON_OFFSETS: Record<ExperienceCategory, { x: number; y: number }> = {
  encuentro_ser_vivo: { x: 0, y: -0.8 },
  cambio: { x: 0, y: -0.2 },
  practica_cuidado: { x: 0.3, y: 0.1 },
  // Centro optico: el triangulo se percibe mas bajo.
  amenaza: { x: 0, y: -1.4 },
  momento_especial: { x: 0, y: -0.7 }
}

const ICON_TWEAKS: Record<ExperienceCategory, { scaleX: number; scaleY: number; rotate: number }> = {
  encuentro_ser_vivo: { scaleX: 0.92, scaleY: 1.08, rotate: 0 },
  cambio: { scaleX: 1, scaleY: 1, rotate: 0 },
  practica_cuidado: { scaleX: 1, scaleY: 1, rotate: 0 },
  amenaza: { scaleX: 1, scaleY: 1, rotate: 0 },
  momento_especial: { scaleX: 1, scaleY: 1, rotate: 0 }
}

function extractSvgBody(raw: string) {
  const match = raw.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i)
  return (match ? match[1] : raw).trim()
}

function extractViewBox(raw: string) {
  const match = raw.match(/viewBox\s*=\s*["']([^"']+)["']/i)
  if (!match) {
    return { minX: 0, minY: 0, width: 24, height: 24 }
  }
  const parts = match[1].split(/[\s,]+/).map((value) => Number.parseFloat(value))
  if (parts.length !== 4 || parts.some((value) => Number.isNaN(value))) {
    return { minX: 0, minY: 0, width: 24, height: 24 }
  }
  return {
    minX: parts[0],
    minY: parts[1],
    width: parts[2],
    height: parts[3]
  }
}

export function renderNodeIcon(options: {
  categoryId: ExperienceCategory
  scale: number
  opacity: number
}) {
  const raw = NODE_ICON_SVGS[options.categoryId] || NODE_ICON_SVGS.momento_especial
  const body = extractSvgBody(raw)
  const viewBox = extractViewBox(raw)
  const viewBoxSize = Math.max(viewBox.width, viewBox.height)
  const baseScale = NODE_VISUAL.iconBaseSize / viewBoxSize
  const viewBoxCenterX = viewBox.minX + viewBox.width / 2
  const viewBoxCenterY = viewBox.minY + viewBox.height / 2
  const offset = ICON_OFFSETS[options.categoryId] || { x: 0, y: 0 }
  const tweak = ICON_TWEAKS[options.categoryId] || { scaleX: 1, scaleY: 1, rotate: 0 }
  const scaleX = options.scale * tweak.scaleX * baseScale
  const scaleY = options.scale * tweak.scaleY * baseScale

  return `
    <g
      transform="translate(${offset.x} ${offset.y}) rotate(${tweak.rotate}) scale(${scaleX} ${scaleY}) translate(-${viewBoxCenterX} -${viewBoxCenterY})"
      opacity="${options.opacity.toFixed(2)}"
      fill="none"
      stroke="#fff"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      ${body}
    </g>
  `
}
