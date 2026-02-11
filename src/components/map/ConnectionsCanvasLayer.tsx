import { useEffect, useMemo, useRef, useState } from 'react'
import { useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import type { LocalExperienceRecord } from '../../services/offline/db'
import type { ExperienceCategory } from '../../types/category'
import { CONNECTIONS_VISUAL } from '../../config/connectionsVisual'
import styles from './ConnectionsCanvasLayer.module.css'

interface ConnectionsCanvasLayerProps {
  experiences: LocalExperienceRecord[]
  zoom: number
  enabled?: boolean
}

type NodeDatum = {
  id: string
  lat: number
  lng: number
  categoryId: ExperienceCategory
}

type EdgeDatum = {
  a: number
  b: number
  dist: number
  seed: number
}

function clamp(min: number, max: number, value: number) {
  return Math.min(max, Math.max(min, value))
}

function hashString(value: string) {
  let hash = 2166136261
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = (hash * 16777619) >>> 0
  }
  return hash
}

function seededNoise(seed: number) {
  const x = Math.sin(seed) * 10000
  return x - Math.floor(x)
}

function seededRng(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (1664525 * state + 1013904223) >>> 0
    return state / 4294967295
  }
}

function getZoomBand(zoom: number) {
  if (zoom >= 15) return 'high'
  if (zoom >= 13) return 'mid'
  return 'low'
}

function getRadius(zoom: number) {
  const { base, min, max, exponent, zoomRef } = CONNECTIONS_VISUAL.radius
  const scaled = base * Math.pow(2, (zoom - zoomRef) * exponent)
  return clamp(min, max, scaled)
}

function getZoomFade(zoom: number) {
  const { start, end } = CONNECTIONS_VISUAL.zoomFade
  if (zoom <= start) return 0
  if (zoom >= end) return 1
  return (zoom - start) / (end - start)
}

function distanceFade(dist: number, radius: number) {
  const t = clamp(0, 1, dist / radius)
  const focus = CONNECTIONS_VISUAL.distanceFade.focus
  const falloff = CONNECTIONS_VISUAL.distanceFade.falloff
  const fade = 1 - Math.abs(t - focus) * falloff
  return clamp(0, 1, fade)
}

function bezierPoint(p1: L.Point, c1: L.Point, c2: L.Point, p2: L.Point, t: number) {
  const mt = 1 - t
  const mt2 = mt * mt
  const t2 = t * t
  const a = mt2 * mt
  const b = 3 * mt2 * t
  const c = 3 * mt * t2
  const d = t * t2
  return new L.Point(
    a * p1.x + b * c1.x + c * c2.x + d * p2.x,
    a * p1.y + b * c1.y + c * c2.y + d * p2.y
  )
}

function bezierTangent(p1: L.Point, c1: L.Point, c2: L.Point, p2: L.Point, t: number) {
  const mt = 1 - t
  return new L.Point(
    3 * mt * mt * (c1.x - p1.x) + 6 * mt * t * (c2.x - c1.x) + 3 * t * t * (p2.x - c2.x),
    3 * mt * mt * (c1.y - p1.y) + 6 * mt * t * (c2.y - c1.y) + 3 * t * t * (p2.y - c2.y)
  )
}

function taperedStroke(ctx: CanvasRenderingContext2D, p1: L.Point, c1: L.Point, c2: L.Point, p2: L.Point, width: number, taper: number, segments: number) {
  for (let i = 0; i < segments; i++) {
    const t0 = i / segments
    const t1 = (i + 1) / segments
    const midT = (t0 + t1) / 2
    const edge = Math.min(midT, 1 - midT)
    const taperFactor = (1 - taper) + taper * Math.sin(Math.PI * edge)
    const w = Math.max(0.4, width * taperFactor)
    const a = bezierPoint(p1, c1, c2, p2, t0)
    const b = bezierPoint(p1, c1, c2, p2, t1)
    ctx.lineWidth = w
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
  }
}

function buildEdges(
  nodes: NodeDatum[],
  map: L.Map,
  zoom: number,
  maxEdges: number,
  k: number
) {
  // Grafo local en pixel-space (kNN) para una densidad visual consistente por zoom.
  const radius = getRadius(zoom)
  const selectRadius = radius * 1.8
  const edges: EdgeDatum[] = []
  const edgeKeys = new Set<string>()

  const points = nodes.map((node) => map.latLngToLayerPoint([node.lat, node.lng]))

  for (let i = 0; i < nodes.length; i++) {
    const distances: Array<{ index: number; dist: number }> = []
    for (let j = 0; j < nodes.length; j++) {
      if (i === j) continue
      const dist = points[i].distanceTo(points[j])
      if (dist < CONNECTIONS_VISUAL.minDist || dist > selectRadius) continue
      distances.push({ index: j, dist })
    }

    distances.sort((a, b) => a.dist - b.dist)
    distances.slice(0, k).forEach((neighbor) => {
      if (edges.length >= maxEdges) return
      const aId = nodes[i].id
      const bId = nodes[neighbor.index].id
      const key = aId < bId ? `${aId}-${bId}` : `${bId}-${aId}`
      if (edgeKeys.has(key)) return
      edgeKeys.add(key)
      edges.push({
        a: i,
        b: neighbor.index,
        dist: neighbor.dist,
        seed: hashString(key)
      })
    })
  }

  return edges
}

export default function ConnectionsCanvasLayer({
  experiences,
  zoom,
  enabled = true
}: ConnectionsCanvasLayerProps) {
  // Canvas dedicado: render rápido con mezcla suave sin cargar DOM/SVG.
  const map = useMap()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const edgesRef = useRef<EdgeDatum[]>([])
  const nodesRef = useRef<NodeDatum[]>([])
  const rafRef = useRef<number | null>(null)
  const lastFrameRef = useRef<number>(0)
  const frameTimesRef = useRef<number[]>([])
  const needsRedrawRef = useRef(true)

  const isLowPower = useMemo(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(max-width: 640px)').matches || (navigator.hardwareConcurrency || 4) <= 4
  }, [])

  const qualityRef = useRef({
    mode: isLowPower ? 'low' : 'full',
    animate: true
  })

  const [qualityVersion, setQualityVersion] = useState(0)
  const [viewportVersion, setViewportVersion] = useState(0)

  useMapEvents({
    zoomend: () => setViewportVersion((prev) => prev + 1),
    moveend: () => setViewportVersion((prev) => prev + 1),
    resize: () => setViewportVersion((prev) => prev + 1)
  })

  useEffect(() => {
    if (!enabled) return
    const bounds = map.getBounds().pad(0.2)
    const nodes = experiences
      .filter((exp) => bounds.contains([exp.latitude, exp.longitude]))
      .map((exp) => ({
        id: exp.localId,
        lat: exp.latitude,
        lng: exp.longitude,
        categoryId: exp.category
      }))

    nodesRef.current = nodes

    const effectiveMaxEdges = qualityRef.current.mode === 'low'
      ? CONNECTIONS_VISUAL.lowPower.maxEdges
      : CONNECTIONS_VISUAL.maxEdges
    const effectiveK = qualityRef.current.mode === 'low'
      ? CONNECTIONS_VISUAL.lowPower.k
      : CONNECTIONS_VISUAL.k
    const densityK = nodes.length > 60 ? Math.max(1, effectiveK - 1) : effectiveK

    edgesRef.current = buildEdges(nodes, map, zoom, effectiveMaxEdges, densityK)
    console.debug('[connections] zoom', zoom, 'nodes', nodes.length, 'edges', edgesRef.current.length, 'radius', getRadius(zoom))
    needsRedrawRef.current = true
  }, [experiences, map, zoom, enabled, viewportVersion, qualityVersion])

  useEffect(() => {
    if (!enabled) return

    const canvas = canvasRef.current
    if (!canvas) return

    const render = (time: number) => {
      if (!canvasRef.current) return
      const ctx = canvasRef.current.getContext('2d')
      if (!ctx) return

      const quality = qualityRef.current
      const lowPower = quality.mode === 'low'
      const fpsLimit = lowPower ? CONNECTIONS_VISUAL.lowPower.fps : 60
      const frameInterval = 1000 / fpsLimit

      if (!quality.animate && !needsRedrawRef.current) {
        rafRef.current = window.requestAnimationFrame(render)
        return
      }

      if (time - lastFrameRef.current < frameInterval && quality.animate) {
        rafRef.current = window.requestAnimationFrame(render)
        return
      }

      const size = map.getSize()
      const targetDpr = lowPower
        ? CONNECTIONS_VISUAL.lowPower.dpr
        : Math.min(2, window.devicePixelRatio || 1)
      const dpr = Math.min(targetDpr, window.devicePixelRatio || 1)

      if (canvas.width !== size.x * dpr || canvas.height !== size.y * dpr) {
        canvas.width = size.x * dpr
        canvas.height = size.y * dpr
        canvas.style.width = `${size.x}px`
        canvas.style.height = `${size.y}px`
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height)

      // El canvas vive dentro del pane (map pane), por lo que dibujamos en layer points.
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'

      const nodes = nodesRef.current
      const edges = edgesRef.current
      const zoomBand = getZoomBand(zoom)
      const zoomFade = getZoomFade(zoom)
      const radius = getRadius(zoom)

      const washWidth = CONNECTIONS_VISUAL.wash.widths[zoomBand]
      const coreWidth = CONNECTIONS_VISUAL.core.widths[zoomBand]
      const blurScale = lowPower ? CONNECTIONS_VISUAL.lowPower.blurScale : 1
      const phase = time * 0.001
      const strands = lowPower ? Math.max(2, CONNECTIONS_VISUAL.braid.strands - 1) : CONNECTIONS_VISUAL.braid.strands
      const grainCount = lowPower ? 15 : CONNECTIONS_VISUAL.grain.count

      for (let i = 0; i < edges.length; i++) {
        const edge = edges[i]
        const nodeA = nodes[edge.a]
        const nodeB = nodes[edge.b]
        if (!nodeA || !nodeB) continue

        const p1 = map.latLngToLayerPoint([nodeA.lat, nodeA.lng])
        const p2 = map.latLngToLayerPoint([nodeB.lat, nodeB.lng])
        const dist = p1.distanceTo(p2)
        if (dist < CONNECTIONS_VISUAL.minDist || dist > radius) continue

        const fade = zoomFade * distanceFade(dist, radius)
        if (fade <= 0) continue

        const dirX = (p2.x - p1.x) / dist
        const dirY = (p2.y - p1.y) / dist
        const perpX = -dirY
        const perpY = dirX

        const jitter = seededNoise(edge.seed)
        const ampBase = clamp(
          CONNECTIONS_VISUAL.curve.min,
          CONNECTIONS_VISUAL.curve.max,
          dist * CONNECTIONS_VISUAL.curve.amplitude
        )
        const wobble = 1 + CONNECTIONS_VISUAL.curve.wobble * Math.sin(phase + edge.seed * 0.01)
        const amplitude = ampBase * (0.6 + jitter * 0.8) * wobble

        const baseC1 = new L.Point(
          p1.x + dirX * dist * 0.33 + perpX * amplitude,
          p1.y + dirY * dist * 0.33 + perpY * amplitude
        )
        const baseC2 = new L.Point(
          p1.x + dirX * dist * 0.66 + perpX * amplitude,
          p1.y + dirY * dist * 0.66 + perpY * amplitude
        )

        // Ribbon braid: 3 hebras con separación y respiración suave.
        for (let s = 0; s < strands; s++) {
          const mid = (strands - 1) / 2
          const baseOffset = (s - mid) * CONNECTIONS_VISUAL.braid.spacing
          const drift = CONNECTIONS_VISUAL.braid.drift * Math.sin(phase * 0.6 + edge.seed * 0.01 + s)
          const offset = baseOffset + drift

          const p1s = new L.Point(p1.x + perpX * offset, p1.y + perpY * offset)
          const p2s = new L.Point(p2.x + perpX * offset, p2.y + perpY * offset)
          const c1s = new L.Point(baseC1.x + perpX * offset, baseC1.y + perpY * offset)
          const c2s = new L.Point(baseC2.x + perpX * offset, baseC2.y + perpY * offset)

          const strandWeight = s === Math.round(mid) ? 1 : 0.75
          const taper = CONNECTIONS_VISUAL.braid.taper
          const segments = lowPower ? 10 : 14

          // Wash - cinta suave
          ctx.save()
          ctx.globalCompositeOperation = 'multiply'
          ctx.strokeStyle = CONNECTIONS_VISUAL.colors.wash
          ctx.globalAlpha = CONNECTIONS_VISUAL.wash.alpha * fade * strandWeight
          ctx.shadowBlur = CONNECTIONS_VISUAL.wash.blur * blurScale
          ctx.shadowColor = CONNECTIONS_VISUAL.colors.wash
          taperedStroke(ctx, p1s, c1s, c2s, p2s, washWidth, taper, segments)
          ctx.restore()

          // Core - trazo medio
          ctx.save()
          ctx.globalCompositeOperation = 'source-over'
          ctx.strokeStyle = CONNECTIONS_VISUAL.colors.core
          ctx.globalAlpha = CONNECTIONS_VISUAL.core.alpha * fade * strandWeight
          taperedStroke(ctx, p1s, c1s, c2s, p2s, coreWidth, taper, segments)
          ctx.restore()
        }

        // Grooves en negativo (surcos tipo topografía)
        if (CONNECTIONS_VISUAL.grooves.enabled) {
          ctx.save()
          ctx.globalCompositeOperation = 'destination-out'
          ctx.globalAlpha = CONNECTIONS_VISUAL.grooves.alpha * fade
          for (let g = 0; g < CONNECTIONS_VISUAL.grooves.passes; g++) {
            ctx.setLineDash(CONNECTIONS_VISUAL.grooves.dash[g] || CONNECTIONS_VISUAL.grooves.dash[0])
            ctx.lineDashOffset = -phase * 8
            ctx.strokeStyle = 'rgba(0,0,0,1)'
            ctx.lineWidth = (CONNECTIONS_VISUAL.grooves.widths[g] || CONNECTIONS_VISUAL.grooves.widths[0]) * (lowPower ? 0.8 : 1)
            ctx.beginPath()
            ctx.moveTo(p1.x, p1.y)
            ctx.bezierCurveTo(baseC1.x, baseC1.y, baseC2.x, baseC2.y, p2.x, p2.y)
            ctx.stroke()
          }
          ctx.restore()
        }

        // Dotted trail sutil
        if (CONNECTIONS_VISUAL.dotted.enabled) {
          ctx.save()
          ctx.globalCompositeOperation = 'screen'
          ctx.strokeStyle = CONNECTIONS_VISUAL.colors.highlight
          ctx.globalAlpha = CONNECTIONS_VISUAL.dotted.alpha * fade
          ctx.lineWidth = CONNECTIONS_VISUAL.dotted.width
          ctx.setLineDash(CONNECTIONS_VISUAL.dotted.dash)
          ctx.lineDashOffset = quality.animate ? -phase * 12 : 0
          ctx.beginPath()
          ctx.moveTo(p1.x, p1.y)
          ctx.bezierCurveTo(baseC1.x, baseC1.y, baseC2.x, baseC2.y, p2.x, p2.y)
          ctx.stroke()
          ctx.restore()
        }

        // Grain suave tipo papel
        if (CONNECTIONS_VISUAL.grain.enabled) {
          const rng = seededRng(edge.seed)
          ctx.save()
          ctx.globalCompositeOperation = 'multiply'
          ctx.fillStyle = CONNECTIONS_VISUAL.colors.wash
          ctx.globalAlpha = CONNECTIONS_VISUAL.grain.alpha * fade
          for (let g = 0; g < grainCount; g++) {
            const t = rng()
            const point = bezierPoint(p1, baseC1, baseC2, p2, t)
            const tangent = bezierTangent(p1, baseC1, baseC2, p2, t)
            const len = Math.max(1, Math.hypot(tangent.x, tangent.y))
            const nx = -tangent.y / len
            const ny = tangent.x / len
            const jitter = (rng() - 0.5) * 2 * CONNECTIONS_VISUAL.grain.radius
            ctx.beginPath()
            ctx.arc(point.x + nx * jitter, point.y + ny * jitter, 0.6 + rng() * 0.6, 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.restore()
        }

        // Destellos sutiles
        if (CONNECTIONS_VISUAL.sparkles.enabled && seededNoise(edge.seed + 3) > 1 - CONNECTIONS_VISUAL.sparkles.probability) {
          ctx.save()
          ctx.globalCompositeOperation = 'screen'
          ctx.fillStyle = 'rgba(255,255,255,1)'
          ctx.globalAlpha = CONNECTIONS_VISUAL.sparkles.alpha * fade
          ctx.beginPath()
          ctx.arc(p1.x + perpX * 2, p1.y + perpY * 2, CONNECTIONS_VISUAL.sparkles.size, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
        }
      }

      needsRedrawRef.current = false

      if (import.meta.env.DEV && edges.length === 0 && nodes.length >= 2) {
        const p1 = map.latLngToLayerPoint([nodes[0].lat, nodes[0].lng])
        const p2 = map.latLngToLayerPoint([nodes[1].lat, nodes[1].lng])
        ctx.save()
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.strokeStyle = 'magenta'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(p1.x, p1.y)
        ctx.lineTo(p2.x, p2.y)
        ctx.stroke()
        ctx.restore()
      }

      // Auto degradación de performance.
      const frameTimes = frameTimesRef.current
      frameTimes.push(time - lastFrameRef.current)
      if (frameTimes.length > 20) frameTimes.shift()
      const avg = frameTimes.reduce((sum, value) => sum + value, 0) / frameTimes.length

      if (avg > CONNECTIONS_VISUAL.perf.stopAnimMs && quality.animate) {
        quality.animate = false
        needsRedrawRef.current = true
      } else if (avg > CONNECTIONS_VISUAL.perf.degradeMs && quality.mode === 'full') {
        quality.mode = 'low'
        setQualityVersion((prev) => prev + 1)
      }

      lastFrameRef.current = time
      rafRef.current = window.requestAnimationFrame(render)
    }

    rafRef.current = window.requestAnimationFrame(render)

    return () => {
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current)
      }
    }
  }, [enabled, map, zoom])

  if (!enabled) return null

  return <canvas ref={canvasRef} className={styles.canvas} />
}
