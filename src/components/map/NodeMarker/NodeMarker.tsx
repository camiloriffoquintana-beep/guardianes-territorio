import { useMemo } from 'react'
import { Marker } from 'react-leaflet'
import L from 'leaflet'
import type { ExperienceCategory } from '../../../types/category'
import { CATEGORIES } from '../../../types/category'
import { NODE_VISUAL } from '../../../config/nodeVisual'
import { renderNodeIcon } from './nodeIcons'
import styles from './NodeMarker.module.css'

interface NodeMarkerProps {
  position: [number, number]
  categoryId: ExperienceCategory
  localId: string
  zoom: number
  variant?: 'normal' | 'ghost' | 'cluster'
  isGhost?: boolean
  clusterCount?: number
  secondaryCategories?: ExperienceCategory[]
  isPulsing?: boolean
  interactive?: boolean
  onClick?: () => void
}

const TAU = Math.PI * 2

function hashString(value: string) {
  let hash = 2166136261
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = (hash * 16777619) >>> 0
  }
  return hash
}

function lcg(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (1664525 * state + 1013904223) >>> 0
    return state / 4294967295
  }
}

function buildBaseProfile(seed: number, steps: number) {
  const rand = lcg(seed)
  const { amplitudes, amplitudeJitter, frequencies, clamp } = NODE_VISUAL.profile
  const a1 = amplitudes[0] + rand() * amplitudeJitter[0]
  const a2 = amplitudes[1] + rand() * amplitudeJitter[1]
  const a3 = amplitudes[2] + rand() * amplitudeJitter[2]
  const k1 = frequencies.primary
  const k2 = frequencies.secondaryRange[0] + Math.floor(rand() * (frequencies.secondaryRange[1] - frequencies.secondaryRange[0] + 1))
  const k3 = frequencies.tertiary
  const p1 = rand() * TAU
  const p2 = rand() * TAU
  const p3 = rand() * TAU

  const profile = Array.from({ length: steps }).map((_, i) => {
    const theta = (i / steps) * TAU
    const wave = a1 * Math.sin(k1 * theta + p1)
      + a2 * Math.sin(k2 * theta + p2)
      + a3 * Math.sin(k3 * theta + p3)
    return Math.max(clamp.min, Math.min(clamp.max, 1 + wave))
  })

  // Suavizado ligero para quitar serrucho.
  return profile.map((_, i) => {
    const prev = profile[(i - 1 + steps) % steps]
    const curr = profile[i]
    const next = profile[(i + 1) % steps]
    return (prev + curr + next) / 3
  })
}

function buildSmoothClosedPath(points: Array<{ x: number; y: number }>) {
  if (points.length < 2) return ''
  const total = points.length
  const get = (index: number) => points[(index + total) % total]

  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`
  for (let i = 0; i < total; i++) {
    const p0 = get(i - 1)
    const p1 = get(i)
    const p2 = get(i + 1)
    const p3 = get(i + 2)
    const c1x = p1.x + (p2.x - p0.x) / 6
    const c1y = p1.y + (p2.y - p0.y) / 6
    const c2x = p2.x - (p3.x - p1.x) / 6
    const c2y = p2.y - (p3.y - p1.y) / 6
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`
  }
  d += ' Z'
  return d
}

// Ajustes visuales: steps (suavidad), amplitudes (organicidad), ringGap/baseRadius (densidad).
function buildRingPath(
  centerX: number,
  centerY: number,
  radius: number,
  profile: number[]
) {
  const steps = profile.length
  const points: Array<{ x: number; y: number }> = []

  for (let i = 0; i < steps; i++) {
    const theta = (i / steps) * TAU
    const r = radius * profile[i]
    points.push({
      x: centerX + Math.cos(theta) * r,
      y: centerY + Math.sin(theta) * r
    })
  }

  return buildSmoothClosedPath(points)
}

function getZoomBand(zoom: number) {
  if (zoom >= NODE_VISUAL.zoomThresholds.high) return 'high'
  if (zoom >= NODE_VISUAL.zoomThresholds.mid) return 'mid'
  return 'low'
}

function buildNodeSvg(
  localId: string,
  categoryId: ExperienceCategory,
  variant: 'normal' | 'ghost' | 'cluster',
  ringCount: number,
  zoomBand: 'high' | 'mid' | 'low',
  clusterCount?: number,
  secondaryCategories?: ExperienceCategory[]
) {
  const seed = hashString(localId)
  const rand = lcg(seed)
  const category = CATEGORIES[categoryId]
  const color = category?.color || '#5C7A4A'
  const ghostFactor = variant === 'ghost' ? NODE_VISUAL.ghostOpacityMultiplier : 1
  const ghostSaturation = variant === 'ghost' ? NODE_VISUAL.ghostSaturation : 1
  const clusterScale = variant === 'cluster' ? NODE_VISUAL.cluster.scaleByZoom[zoomBand] : 1

  const size = NODE_VISUAL.size * clusterScale
  const center = size / 2
  const baseRadius = NODE_VISUAL.baseRadius * clusterScale
  const ringGap = NODE_VISUAL.ringGap * clusterScale
  const ringBlurId = `ring-blur-${seed}`
  const washBlurId = `wash-blur-${seed}`
  const washId = `wash-${seed}`
  const diamondBlurId = `diamond-blur-${seed}`
  const diamondBlurIdMid = `diamond-blur-mid-${seed}`
  const diamondWashId = `diamond-wash-${seed}`
  const profile = buildBaseProfile(seed, NODE_VISUAL.profile.steps)

  const allRings = Array.from({ length: NODE_VISUAL.ringCountByZoom.high }).map((_, index) => {
    const base = baseRadius + index * ringGap
    const jitter = NODE_VISUAL.ringRadiusJitter[0] + rand() * (NODE_VISUAL.ringRadiusJitter[1] - NODE_VISUAL.ringRadiusJitter[0])
    const radius = base * jitter
    const t = NODE_VISUAL.ringCountByZoom.high > 1 ? index / (NODE_VISUAL.ringCountByZoom.high - 1) : 0
    const opacity = (NODE_VISUAL.ringOpacityRange[0] + (NODE_VISUAL.ringOpacityRange[1] - NODE_VISUAL.ringOpacityRange[0]) * t) * ghostFactor
    const strokeWidth = NODE_VISUAL.ringStrokeWidthRange[0] + (NODE_VISUAL.ringStrokeWidthRange[1] - NODE_VISUAL.ringStrokeWidthRange[0]) * t
    const dash = variant === 'ghost' ? NODE_VISUAL.ringDash : ''
    const path = buildRingPath(center, center, radius, profile)
    return {
      path,
      opacity: Math.max(0.06, opacity),
      strokeWidth: Math.max(0.35, strokeWidth),
      dash
    }
  })

  const visibleRings = allRings.slice(0, ringCount)
  const washPath = buildRingPath(
    center,
    center,
    baseRadius + (NODE_VISUAL.ringCountByZoom.high - 1) * ringGap + NODE_VISUAL.haloRadius * clusterScale,
    profile
  )

  const ringMarkup = visibleRings.map((ring) => (
    `<path d="${ring.path}"
      fill="none"
      stroke="rgba(255,255,255, ${ring.opacity.toFixed(2)})"
      stroke-width="${ring.strokeWidth.toFixed(2)}"
      stroke-linecap="round"
      stroke-linejoin="round"
      ${ring.dash ? `stroke-dasharray="${ring.dash}"` : ''}
      filter="url(#${ringBlurId})"
    />`
  )).join('')

  const iconScaleValue = NODE_VISUAL.iconScale * clusterScale
  const iconOpacity = NODE_VISUAL.iconOpacity * ghostFactor
  // Icono central vectorial (sin glyphs/emoji).
  // Icono central vectorial (SVG inline, sin glyphs).
  const iconMarkup = renderNodeIcon({ categoryId, scale: iconScaleValue, opacity: iconOpacity })
  const haloOuterOpacity = NODE_VISUAL.haloOpacity * NODE_VISUAL.haloOuterOpacityFactor
  const diamondOuterSize = NODE_VISUAL.diamondSize * NODE_VISUAL.diamondAuraScale * clusterScale
  const diamondMidSize = NODE_VISUAL.diamondSize * NODE_VISUAL.diamondMidScale * clusterScale
  const diamondCoreSize = NODE_VISUAL.diamondSize * NODE_VISUAL.diamondCoreScale * clusterScale
  const diamondMidOpacity = NODE_VISUAL.diamondAuraOpacity * NODE_VISUAL.diamondMidOpacityFactor

  // Lógica de cluster: icono dominante + acentos secundarios + contador +N.
  const accentCategories = variant === 'cluster'
    ? (secondaryCategories || []).filter((cat) => cat !== categoryId).slice(0, NODE_VISUAL.cluster.accentMax)
    : []

  const accentMarkup = accentCategories.map((cat, index) => {
    const accentPath = renderNodeIcon({
      categoryId: cat,
      scale: NODE_VISUAL.cluster.accentScale * clusterScale,
      opacity: NODE_VISUAL.cluster.accentOpacity
    })
    const pos = NODE_VISUAL.cluster.accentPositions[index] || NODE_VISUAL.cluster.accentPositions[0]
    const x = pos.x * clusterScale
    const y = pos.y * clusterScale
    return `
      <g transform="translate(${x} ${y})">
        ${accentPath}
      </g>
    `
  }).join('')

  const counterValue = clusterCount ? Math.max(0, clusterCount - 1) : 0
  const counterMarkup = variant === 'cluster' && counterValue > 0
    ? `
      <text x="${center + NODE_VISUAL.cluster.counter.offset.x * clusterScale}"
        y="${center + NODE_VISUAL.cluster.counter.offset.y * clusterScale}"
        text-anchor="middle"
        dominant-baseline="middle"
        font-size="${NODE_VISUAL.cluster.counter.fontSize * clusterScale}"
        font-family="${NODE_VISUAL.cluster.counter.fontFamily}"
        fill="#fff"
        opacity="${NODE_VISUAL.cluster.counter.opacity}">
        +${counterValue}
      </text>
    `
    : ''

  return `
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg" overflow="visible">
      <defs>
        <filter id="${ringBlurId}" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="${NODE_VISUAL.ringBlur}" />
        </filter>
        <filter id="${washBlurId}" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="${NODE_VISUAL.haloBlur}" />
        </filter>
        <filter id="${diamondBlurId}" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="${NODE_VISUAL.diamondBlur}" />
        </filter>
        <filter id="${diamondBlurIdMid}" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="${(NODE_VISUAL.diamondBlur * 0.6).toFixed(1)}" />
        </filter>
        <radialGradient id="${washId}" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stop-color="${color}" stop-opacity="${(NODE_VISUAL.haloOpacity * ghostFactor).toFixed(2)}" />
          <stop offset="70%" stop-color="${color}" stop-opacity="${(haloOuterOpacity * ghostFactor).toFixed(2)}" />
          <stop offset="100%" stop-color="${color}" stop-opacity="0" />
        </radialGradient>
        <radialGradient id="${diamondWashId}" cx="50%" cy="50%" r="70%">
          <stop offset="0%" stop-color="${color}" stop-opacity="${(NODE_VISUAL.diamondAuraOpacity * ghostFactor).toFixed(2)}" />
          <stop offset="75%" stop-color="${color}" stop-opacity="${(NODE_VISUAL.diamondAuraOpacity * 0.35 * ghostFactor).toFixed(2)}" />
          <stop offset="100%" stop-color="${color}" stop-opacity="0" />
        </radialGradient>
      </defs>
      <g style="filter: saturate(${ghostSaturation});">
        <path d="${washPath}" fill="url(#${washId})" filter="url(#${washBlurId})" />
        ${ringMarkup}
        <g transform="translate(${center} ${center})">
          <rect x="-${diamondOuterSize / 2}" y="-${diamondOuterSize / 2}" width="${diamondOuterSize}" height="${diamondOuterSize}"
            rx="${NODE_VISUAL.diamondCornerRadius * clusterScale}" ry="${NODE_VISUAL.diamondCornerRadius * clusterScale}" transform="rotate(45)" fill="url(#${diamondWashId})" filter="url(#${diamondBlurId})" />
          <rect x="-${diamondMidSize / 2}" y="-${diamondMidSize / 2}" width="${diamondMidSize}" height="${diamondMidSize}"
            rx="${NODE_VISUAL.diamondMidCornerRadius * clusterScale}" ry="${NODE_VISUAL.diamondMidCornerRadius * clusterScale}" transform="rotate(45)" fill="url(#${diamondWashId})" opacity="${(diamondMidOpacity * ghostFactor).toFixed(2)}" filter="url(#${diamondBlurIdMid})" />
          <rect x="-${diamondCoreSize / 2}" y="-${diamondCoreSize / 2}" width="${diamondCoreSize}" height="${diamondCoreSize}"
            rx="${NODE_VISUAL.diamondCoreCornerRadius * clusterScale}" ry="${NODE_VISUAL.diamondCoreCornerRadius * clusterScale}" transform="rotate(45)" fill="${color}" opacity="${(NODE_VISUAL.diamondCoreOpacity * ghostFactor).toFixed(2)}" />
          ${iconMarkup}
          ${accentMarkup}
        </g>
        ${counterMarkup}
      </g>
    </svg>
  `
}

export function createNodeIcon(options: {
  localId: string
  categoryId: ExperienceCategory
  zoom: number
  variant?: 'normal' | 'ghost' | 'cluster'
  clusterCount?: number
  secondaryCategories?: ExperienceCategory[]
  className?: string
}) {
  const zoomBand = getZoomBand(options.zoom)
  const ringCount = zoomBand === 'high'
    ? NODE_VISUAL.ringCountByZoom.high
    : zoomBand === 'mid'
      ? NODE_VISUAL.ringCountByZoom.mid
      : NODE_VISUAL.ringCountByZoom.low

  const resolvedVariant = options.variant ?? 'normal'
  const svg = buildNodeSvg(
    options.localId,
    options.categoryId,
    resolvedVariant,
    ringCount,
    zoomBand,
    options.clusterCount,
    options.secondaryCategories
  )

  const clusterScale = resolvedVariant === 'cluster'
    ? NODE_VISUAL.cluster.scaleByZoom[zoomBand]
    : 1

  const size = NODE_VISUAL.size * clusterScale

  const className = [styles.nodeMarker, options.className].filter(Boolean).join(' ')

  return L.divIcon({
    className,
    html: svg,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2]
  })
}

export default function NodeMarker({
  position,
  categoryId,
  localId,
  zoom,
  variant,
  isGhost = false,
  clusterCount,
  secondaryCategories,
  isPulsing = false,
  interactive = false,
  onClick
}: NodeMarkerProps) {
  const resolvedVariant = variant ?? (isGhost ? 'ghost' : 'normal')

  const icon = useMemo(() => {
    return createNodeIcon({
      localId,
      categoryId,
      zoom,
      variant: resolvedVariant,
      clusterCount,
      secondaryCategories,
      className: [
        isPulsing ? styles.isPulsing : '',
        interactive ? styles.interactive : ''
      ].filter(Boolean).join(' ')
    })
  }, [localId, categoryId, resolvedVariant, zoom, clusterCount, secondaryCategories, isPulsing, interactive])

  return (
    <Marker
      position={position}
      icon={icon}
      interactive={interactive}
      eventHandlers={onClick ? { click: onClick } : undefined}
    />
  )
}
