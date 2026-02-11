import { CircleMarker } from 'react-leaflet'
import styles from './WaterRipples.module.css'

interface WaterRipplesProps {
  latitude: number
  longitude: number
  color: string
  intensity?: number // 0-1, affects ripple size and opacity
  isGhost?: boolean
}

/**
 * WaterRipples - Ondas concentricas usando CircleMarker de Leaflet
 *
 * Crea multiples circulos concentricos con animacion CSS global.
 */
export default function WaterRipples({
  latitude,
  longitude,
  color,
  intensity = 0.7,
  isGhost = false
}: WaterRipplesProps) {
  const baseOpacity = isGhost ? 0.18 : 0.28
  const baseRadius = 12 + intensity * 6
  const ringGap = 10 + intensity * 4
  const ringRadii = [baseRadius, baseRadius + ringGap, baseRadius + ringGap * 2]
  const ringOpacities = [baseOpacity, baseOpacity * 0.8, baseOpacity * 0.6]
  const ringClasses = [styles.rippleRingA, styles.rippleRingB, styles.rippleRingC]

  return (
    <>
      {ringRadii.map((radius, index) => (
        <CircleMarker
          key={`ripple-${index}`}
          center={[latitude, longitude]}
          radius={radius}
          pathOptions={{
            color: color,
            weight: isGhost ? 0.6 : 0.9,
            opacity: ringOpacities[index],
            fillColor: color,
            fillOpacity: ringOpacities[index] * 0.12,
            className: `${styles.ripplePath} ${ringClasses[index]}`
          }}
        />
      ))}
    </>
  )
}
