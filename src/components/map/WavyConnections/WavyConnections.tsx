import { Polyline } from 'react-leaflet'
import { Fragment, useMemo } from 'react'
import styles from './WavyConnections.module.css'

interface Connection {
  from: { lat: number; lng: number }
  to: { lat: number; lng: number }
  opacity?: number
  strength?: number
  isGhost?: boolean
}

interface WavyConnectionsProps {
  connections: Connection[]
  color?: string
}

/**
 * Genera un hash simple para variacion reproducible
 */
function simpleHash(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const str = `${lat1.toFixed(4)}-${lng1.toFixed(4)}-${lat2.toFixed(4)}-${lng2.toFixed(4)}`
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash
  }
  return Math.abs(hash)
}

/**
 * Genera puntos intermedios para crear una linea ondulada
 */
function generateWavyPoints(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
  hash: number
): [number, number][] {
  const points: [number, number][] = []
  const segments = 12 // Numero de segmentos para la curva

  // Vector de direccion
  const dx = to.lng - from.lng
  const dy = to.lat - from.lat
  const length = Math.sqrt(dx * dx + dy * dy)
  if (length === 0) {
    return [[from.lat, from.lng], [to.lat, to.lng]]
  }

  // Vector perpendicular normalizado
  const perpX = -dy / length
  const perpY = dx / length

  // Amplitud de la onda basada en hash (reproducible)
  const normalizedLength = Math.max(length, 0.0006)
  const baseAmplitude = normalizedLength * (0.12 + ((hash % 60) / 100) * 0.06)
  const waveAmplitude = Math.max(baseAmplitude, 0.00012)
  const phase = (hash % 360) * (Math.PI / 180)

  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    // Posicion base en la linea recta
    const baseLat = from.lat + dy * t
    const baseLng = from.lng + dx * t

    // Desplazamiento sinusoidal perpendicular
    const waveOffset = (Math.sin(t * Math.PI * 2 + phase) +
      0.35 * Math.sin(t * Math.PI * 6 + phase)) * waveAmplitude

    points.push([
      baseLat + perpX * waveOffset,
      baseLng + perpY * waveOffset
    ])
  }

  return points
}

/**
 * WavyConnections - Lineas onduladas organicas entre experiencias
 *
 * Usa Polyline de Leaflet con puntos intermedios calculados
 * para crear un efecto de curva suave.
 */
export default function WavyConnections({
  connections,
  color = '#5C7A4A'
}: WavyConnectionsProps) {
  // Pre-calcular los paths ondulados
  const wavyPaths = useMemo(() => {
    return connections.map(conn => {
      const hash = simpleHash(conn.from.lat, conn.from.lng, conn.to.lat, conn.to.lng)
      const points = generateWavyPoints(conn.from, conn.to, hash)
      return {
        ...conn,
        points,
        id: `wavy-${hash}`
      }
    })
  }, [connections])

  if (connections.length === 0) return null

  return (
    <>
      {wavyPaths.map(path => {
        const baseOpacity = path.isGhost ? 0.22 : 0.55
        const finalOpacity = (path.opacity ?? 1) * baseOpacity
        const strength = Math.min(1, Math.max(0.2, path.strength ?? 0.6))
        const weightBase = (path.isGhost ? 0.9 : 1.1) + strength * 1.2

        return (
          <Fragment key={path.id}>
            <Polyline
              positions={path.points}
              pathOptions={{
                color: color,
                weight: weightBase * 2.6,
                opacity: finalOpacity * 0.18,
                lineCap: 'round',
                lineJoin: 'round',
                className: `${styles.wavyBase} ${styles.wavyGlow}`
              }}
            />
            <Polyline
              positions={path.points}
              pathOptions={{
                color: color,
                weight: weightBase * 1.6,
                opacity: finalOpacity * 0.35,
                lineCap: 'round',
                lineJoin: 'round',
                className: `${styles.wavyBase} ${styles.wavySoft}`
              }}
            />
            <Polyline
              positions={path.points}
              pathOptions={{
                color: color,
                weight: weightBase * 0.9,
                opacity: finalOpacity,
                dashArray: path.isGhost ? '3, 14' : '6, 12',
                lineCap: 'round',
                lineJoin: 'round',
                className: path.isGhost
                  ? `${styles.wavyBase} ${styles.wavyCore} ${styles.ghost}`
                  : `${styles.wavyBase} ${styles.wavyCore}`
              }}
            />
          </Fragment>
        )
      })}
    </>
  )
}
