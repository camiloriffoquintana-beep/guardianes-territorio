import { useMemo } from 'react'
import { Marker } from 'react-leaflet'
import type { ExperienceCategory } from '../../../types/category'
import { createNodeIcon } from './createNodeIcon'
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
