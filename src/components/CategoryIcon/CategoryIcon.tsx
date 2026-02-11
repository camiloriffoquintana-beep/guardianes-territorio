import type { ExperienceCategory } from '../../types/category'
import eyesSvg from '../../assets/icons/nodes/eyes.svg?raw'
import arrowsClockwiseSvg from '../../assets/icons/nodes/arrows-clockwise.svg?raw'
import armFlexSvg from '../../assets/icons/nodes/arm-flex.svg?raw'
import warningTriangleSvg from '../../assets/icons/nodes/warning-triangle.svg?raw'
import heartSvg from '../../assets/icons/nodes/heart.svg?raw'

interface CategoryIconProps {
  categoryId: ExperienceCategory
  size?: number
  className?: string
}

const CATEGORY_SVGS: Record<ExperienceCategory, string> = {
  encuentro_ser_vivo: eyesSvg,
  cambio: arrowsClockwiseSvg,
  practica_cuidado: armFlexSvg,
  amenaza: warningTriangleSvg,
  momento_especial: heartSvg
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
  return { minX: parts[0], minY: parts[1], width: parts[2], height: parts[3] }
}

export default function CategoryIcon({ categoryId, size = 28, className }: CategoryIconProps) {
  const raw = CATEGORY_SVGS[categoryId] || heartSvg
  const body = extractSvgBody(raw)
  const viewBox = extractViewBox(raw)
  const centerX = viewBox.minX + viewBox.width / 2
  const centerY = viewBox.minY + viewBox.height / 2
  const innerScale = 1
  const transform = `translate(${centerX} ${centerY}) scale(${innerScale}) translate(-${centerX} -${centerY})`

  // Ajusta tamano con `size` y color con CSS (currentColor).
  return (
    <svg
      width={size}
      height={size}
      viewBox={`${viewBox.minX} ${viewBox.minY} ${viewBox.width} ${viewBox.height}`}
      className={className}
      aria-hidden="true"
    >
      <g
        transform={transform}
        fill="currentColor"
        stroke="none"
        dangerouslySetInnerHTML={{ __html: body }}
      />
    </svg>
  )
}
