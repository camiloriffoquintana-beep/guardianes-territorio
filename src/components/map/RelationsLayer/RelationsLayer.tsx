import { useEffect, useMemo, useState } from 'react'
import { Polyline, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import type { LocalExperienceRecord } from '../../../services/offline/db'
import { RELATIONS_VISUAL } from '../../../config/relationsVisual'

interface RelationsLayerProps {
  experiences: LocalExperienceRecord[]
  zoom: number
  enabled?: boolean
}

type EdgePath = {
  id: string
  path: L.LatLngExpression[]
}

function isLowPower() {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(max-width: 640px)').matches || (navigator.hardwareConcurrency || 4) <= 4
}

function hashString(value: string) {
  let hash = 2166136261
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = (hash * 16777619) >>> 0
  }
  return hash
}

function buildCurvedPath(map: L.Map, a: L.LatLng, b: L.LatLng, seed: number) {
  if (!RELATIONS_VISUAL.curve.enabled) return [a, b]
  const p1 = map.latLngToLayerPoint(a)
  const p2 = map.latLngToLayerPoint(b)
  const dist = p1.distanceTo(p2)
  if (dist < 30) return [a, b]

  const mid = L.point((p1.x + p2.x) / 2, (p1.y + p2.y) / 2)
  const dir = L.point(p2.x - p1.x, p2.y - p1.y)
  const len = Math.max(1, Math.hypot(dir.x, dir.y))
  const nx = -dir.y / len
  const ny = dir.x / len
  const jitter = (hashString(String(seed)) % 1000) / 1000
  const offset = (jitter - 0.5) * 2 * RELATIONS_VISUAL.curve.offset
  const displaced = L.point(mid.x + nx * offset, mid.y + ny * offset)
  return [a, map.layerPointToLatLng(displaced), b]
}

function buildEdgesByAuthor(nodes: LocalExperienceRecord[], map: L.Map) {
  const edges: EdgePath[] = []
  const lowPower = isLowPower()
  const maxEdgesTotal = lowPower ? RELATIONS_VISUAL.lowPower.maxEdgesTotal : RELATIONS_VISUAL.maxEdgesTotal
  const maxPerAuthor = lowPower ? RELATIONS_VISUAL.lowPower.maxEdgesPerAuthor : RELATIONS_VISUAL.maxEdgesPerAuthor

  const groups = new Map<string, LocalExperienceRecord[]>()
  nodes.forEach((node) => {
    const key = node.userId || 'unknown'
    const list = groups.get(key)
    if (list) list.push(node)
    else groups.set(key, [node])
  })

  groups.forEach((items) => {
    if (edges.length >= maxEdgesTotal) return
    if (items.length < 2) return
    const sorted = [...items].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    let count = 0
    for (let i = 1; i < sorted.length && count < maxPerAuthor && edges.length < maxEdgesTotal; i++) {
      const a = sorted[i - 1]
      const b = sorted[i]
      edges.push({
        id: `${a.localId}-${b.localId}`,
        path: buildCurvedPath(map, L.latLng(a.latitude, a.longitude), L.latLng(b.latitude, b.longitude), hashString(a.userId))
      })
      count += 1
    }
  })

  return edges
}

// Fallback si no hay autor: secuencia temporal por categoría.
function buildEdgesByCategory(nodes: LocalExperienceRecord[], map: L.Map) {
  const edges: EdgePath[] = []
  const lowPower = isLowPower()
  const maxEdgesTotal = lowPower ? RELATIONS_VISUAL.lowPower.maxEdgesTotal : RELATIONS_VISUAL.maxEdgesTotal
  const maxPerCategory = lowPower ? RELATIONS_VISUAL.lowPower.maxEdgesPerAuthor : RELATIONS_VISUAL.maxEdgesPerAuthor

  const groups = new Map<string, LocalExperienceRecord[]>()
  nodes.forEach((node) => {
    const key = node.category
    const list = groups.get(key)
    if (list) list.push(node)
    else groups.set(key, [node])
  })

  groups.forEach((items, key) => {
    if (edges.length >= maxEdgesTotal) return
    if (items.length < 2) return
    const sorted = [...items].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    let count = 0
    for (let i = 1; i < sorted.length && count < maxPerCategory && edges.length < maxEdgesTotal; i++) {
      const a = sorted[i - 1]
      const b = sorted[i]
      edges.push({
        id: `${key}-${a.localId}-${b.localId}`,
        path: buildCurvedPath(map, L.latLng(a.latitude, a.longitude), L.latLng(b.latitude, b.longitude), hashString(key))
      })
      count += 1
    }
  })

  return edges
}

export default function RelationsLayer({ experiences, zoom, enabled = false }: RelationsLayerProps) {
  const map = useMap()
  const [edges, setEdges] = useState<EdgePath[]>([])
  const [viewportVersion, setViewportVersion] = useState(0)
  // Usamos renderer canvas para mantener el costo bajo.
  const canvasRenderer = useMemo(() => L.canvas({ padding: 0.5 }), [])
  const lowPower = isLowPower()

  useMapEvents({
    zoomend: () => setViewportVersion((prev) => prev + 1),
    moveend: () => setViewportVersion((prev) => prev + 1)
  })

  useEffect(() => {
    if (!enabled) {
      setEdges([])
      return
    }

    const bounds = map.getBounds().pad(RELATIONS_VISUAL.viewportPadding)
    const visible = experiences.filter((exp) => bounds.contains([exp.latitude, exp.longitude]))
    const hasAuthor = visible.some((exp) => exp.userId)

    const nextEdges = hasAuthor
      ? buildEdgesByAuthor(visible, map)
      : buildEdgesByCategory(visible, map)

    setEdges(nextEdges)
  }, [enabled, experiences, map, zoom, viewportVersion])

  if (!enabled || edges.length === 0) return null

  const baseWeight = RELATIONS_VISUAL.base.weight * (lowPower ? RELATIONS_VISUAL.lowPower.weightScale : 1)
  const highlightWeight = RELATIONS_VISUAL.highlight.weight * (lowPower ? RELATIONS_VISUAL.lowPower.weightScale : 1)

  return (
    <>
      {edges.map((edge) => (
        <Polyline
          key={`base-${edge.id}`}
          positions={edge.path}
          renderer={canvasRenderer}
          pathOptions={{
            color: RELATIONS_VISUAL.base.color,
            weight: baseWeight,
            opacity: RELATIONS_VISUAL.base.opacity
          }}
        />
      ))}
      {edges.map((edge) => (
        <Polyline
          key={`highlight-${edge.id}`}
          positions={edge.path}
          renderer={canvasRenderer}
          pathOptions={{
            color: RELATIONS_VISUAL.highlight.color,
            weight: highlightWeight,
            opacity: RELATIONS_VISUAL.highlight.opacity,
            dashArray: RELATIONS_VISUAL.highlight.dashArray
          }}
        />
      ))}
    </>
  )
}
