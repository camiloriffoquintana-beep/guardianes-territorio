import { useEffect, useRef } from 'react'
import { useMap } from 'react-leaflet'
import L from 'leaflet'
import type { LocalExperienceRecord } from '../../../services/offline/db'

export type FlowMode = 'low' | 'mid' | 'high'

interface FlowCanvasOverlayProps {
  experiences: LocalExperienceRecord[]
  mode: FlowMode
  color?: string
  clusterDistance?: number
  neighbors?: number
}

interface FlowPoint {
  id: string
  lat: number
  lng: number
  x: number
  y: number
  isGhost: boolean
}

interface FlowCluster {
  id: string
  points: FlowPoint[]
  centroid: FlowPoint
}

interface FlowEdge {
  id: string
  from: FlowPoint
  to: FlowPoint
  distance: number
  tier: 'local' | 'macro'
  isGhost: boolean
}

class FlowCanvasLayer extends L.Layer {
  declare _map: L.Map
  private canvas: HTMLCanvasElement | null = null
  private ctx: CanvasRenderingContext2D | null = null
  private washCanvas: HTMLCanvasElement | null = null
  private washCtx: CanvasRenderingContext2D | null = null
  private data: LocalExperienceRecord[] = []
  private mode: FlowMode = 'mid'
  private color: string = '#5C7A4A'
  private clusterDistance = 520
  private neighbors = 5
  private cachedClusters: FlowCluster[] = []
  private cachedEdges: FlowEdge[] = []
  private needsRebuild = true

  setData(nextData: LocalExperienceRecord[], options: {
    mode: FlowMode
    color: string
    clusterDistance: number
    neighbors: number
  }) {
    this.data = nextData
    this.mode = options.mode
    this.color = options.color
    this.clusterDistance = options.clusterDistance
    this.neighbors = options.neighbors
    this.needsRebuild = true
    this.drawFrame()
  }

  onAdd(map: L.Map): this {
    const paneName = 'flow-canvas'
    if (!map.getPane(paneName)) {
      map.createPane(paneName)
    }
    const pane = map.getPane(paneName) as HTMLElement
    pane.style.zIndex = '340'
    pane.style.pointerEvents = 'none'
    pane.style.mixBlendMode = 'multiply'

    this.canvas = L.DomUtil.create('canvas', 'flow-canvas') as HTMLCanvasElement
    this.ctx = this.canvas.getContext('2d')
    pane.appendChild(this.canvas)

    this.washCanvas = document.createElement('canvas')
    this.washCtx = this.washCanvas.getContext('2d')

    map.on('move zoom resize', this.reset, this)
    this.reset()
    return this
  }

  onRemove(map: L.Map): this {
    map.off('move zoom resize', this.reset, this)
    if (this.canvas && this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas)
    }
    this.canvas = null
    this.ctx = null
    this.washCanvas = null
    this.washCtx = null
    return this
  }

  private reset() {
    if (!this.canvas || !this.ctx || !this._map) return
    const map = this._map
    const size = map.getSize()
    const topLeft = map.containerPointToLayerPoint([0, 0])
    L.DomUtil.setPosition(this.canvas, topLeft)

    const pixelRatio = window.devicePixelRatio || 1
    this.canvas.width = size.x * pixelRatio
    this.canvas.height = size.y * pixelRatio
    this.canvas.style.width = `${size.x}px`
    this.canvas.style.height = `${size.y}px`
    this.ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)

    if (this.washCanvas && this.washCtx) {
      this.washCanvas.width = size.x * pixelRatio
      this.washCanvas.height = size.y * pixelRatio
      this.washCanvas.style.width = `${size.x}px`
      this.washCanvas.style.height = `${size.y}px`
      this.washCtx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
    }

    this.needsRebuild = true
    this.drawFrame()
  }

  private drawFrame() {
    if (!this.canvas || !this.ctx || !this._map) return
    const ctx = this.ctx
    const map = this._map
    const size = map.getSize()

    ctx.clearRect(0, 0, size.x, size.y)

    if (this.data.length === 0) return

    if (this.needsRebuild) {
      this.cachedClusters = this.buildClusters(map)
      this.cachedEdges = this.buildEdges(map, this.cachedClusters)
      this.needsRebuild = false
    }

    if (this.mode !== 'high') {
      this.drawWash(map, this.cachedClusters)
    }

    if (this.mode !== 'low') {
      this.drawNucleus(map, this.cachedClusters)
      this.drawRibbons(map, this.cachedEdges)
    }

    if (this.mode === 'high') {
      this.drawNodes(map, this.cachedClusters)
    }
  }

  private buildClusters(map: L.Map): FlowCluster[] {
    const points: FlowPoint[] = this.data.map(exp => {
      const latlng = L.latLng(exp.latitude, exp.longitude)
      const point = map.latLngToContainerPoint(latlng)
      return {
        id: exp.localId,
        lat: exp.latitude,
        lng: exp.longitude,
        x: point.x,
        y: point.y,
        isGhost: exp.temporalityType === 'pasado_lejano'
      }
    })

    const clusters: FlowCluster[] = []
    const visited = new Set<number>()

    for (let i = 0; i < points.length; i++) {
      if (visited.has(i)) continue
      const queue = [i]
      visited.add(i)
      const cluster: FlowPoint[] = []

      while (queue.length > 0) {
        const idx = queue.shift() as number
        const current = points[idx]
        cluster.push(current)

        for (let j = 0; j < points.length; j++) {
          if (visited.has(j)) continue
          const candidate = points[j]
          const dist = map.distance([current.lat, current.lng], [candidate.lat, candidate.lng])
          if (dist <= this.clusterDistance) {
            visited.add(j)
            queue.push(j)
          }
        }
      }

      const centroid = this.computeCentroid(map, cluster, clusters.length)
      clusters.push({
        id: `cluster-${clusters.length}`,
        points: cluster,
        centroid
      })
    }

    return clusters
  }

  private buildEdges(map: L.Map, clusters: FlowCluster[]): FlowEdge[] {
    const edges = new Map<string, FlowEdge>()

    const addEdge = (from: FlowPoint, to: FlowPoint, distance: number, tier: 'local' | 'macro') => {
      const key = `${tier}--${[from.id, to.id].sort().join('--')}`
      const existing = edges.get(key)
      const isGhost = from.isGhost || to.isGhost
      if (!existing || distance < existing.distance) {
        edges.set(key, {
          id: key,
          from,
          to,
          distance,
          tier,
          isGhost
        })
      }
    }

    clusters.forEach(cluster => {
      if (cluster.points.length < 2) return

      // MST base to keep the cluster connected
      const inTree = new Set<number>()
      inTree.add(0)
      while (inTree.size < cluster.points.length) {
        let bestI = -1
        let bestJ = -1
        let bestDist = Number.POSITIVE_INFINITY
        for (const i of inTree) {
          for (let j = 0; j < cluster.points.length; j++) {
            if (inTree.has(j)) continue
            const dist = map.distance(
              [cluster.points[i].lat, cluster.points[i].lng],
              [cluster.points[j].lat, cluster.points[j].lng]
            )
            if (dist < bestDist) {
              bestDist = dist
              bestI = i
              bestJ = j
            }
          }
        }
        if (bestI >= 0 && bestJ >= 0) {
          addEdge(cluster.points[bestI], cluster.points[bestJ], bestDist, 'local')
          inTree.add(bestJ)
        } else {
          break
        }
      }

      // kNN extra edges for density
      for (let i = 0; i < cluster.points.length; i++) {
        const source = cluster.points[i]
        const neighbors = cluster.points
          .filter((_, idx) => idx !== i)
          .map(target => ({
            target,
            distance: map.distance([source.lat, source.lng], [target.lat, target.lng])
          }))
          .sort((a, b) => a.distance - b.distance)
          .slice(0, this.neighbors)

        neighbors.forEach(({ target, distance }) => {
          addEdge(source, target, distance, 'local')
        })
      }
    })

    // Macro network between cluster centroids (main river)
    if (clusters.length > 1) {
      const centroids = clusters.map(cluster => cluster.centroid)
      const inTree = new Set<number>()
      inTree.add(0)
      while (inTree.size < centroids.length) {
        let bestI = -1
        let bestJ = -1
        let bestDist = Number.POSITIVE_INFINITY
        for (const i of inTree) {
          for (let j = 0; j < centroids.length; j++) {
            if (inTree.has(j)) continue
            const dist = map.distance([centroids[i].lat, centroids[i].lng], [centroids[j].lat, centroids[j].lng])
            if (dist < bestDist) {
              bestDist = dist
              bestI = i
              bestJ = j
            }
          }
        }
        if (bestI >= 0 && bestJ >= 0) {
          addEdge(centroids[bestI], centroids[bestJ], bestDist, 'macro')
          inTree.add(bestJ)
        } else {
          break
        }
      }
    }

    return Array.from(edges.values())
  }

  private drawWash(map: L.Map, clusters: FlowCluster[]) {
    if (!this.washCanvas || !this.washCtx || !this.ctx) return
    const washCtx = this.washCtx
    const size = map.getSize()
    washCtx.clearRect(0, 0, size.x, size.y)

    const zoom = map.getZoom()
    const radius = zoom <= 12 ? 240 : zoom <= 14 ? 180 : 130
    const baseAlpha = zoom <= 12 ? 0.2 : 0.14

    clusters.forEach(cluster => {
      if (cluster.points.length < 2) return
      cluster.points.forEach(point => {
        const gradient = washCtx.createRadialGradient(point.x, point.y, 0, point.x, point.y, radius)
        gradient.addColorStop(0, this.withAlpha(this.color, baseAlpha))
        gradient.addColorStop(0.55, this.withAlpha(this.color, baseAlpha * 0.45))
        gradient.addColorStop(1, this.withAlpha(this.color, 0))
        washCtx.fillStyle = gradient
        washCtx.fillRect(point.x - radius, point.y - radius, radius * 2, radius * 2)
      })
    })

    const ctx = this.ctx
    ctx.save()
    ctx.globalCompositeOperation = 'source-over'
    ctx.filter = zoom <= 12 ? 'blur(20px)' : zoom <= 14 ? 'blur(12px)' : 'blur(8px)'
    ctx.globalAlpha = zoom <= 12 ? 0.6 : 0.48
    ctx.drawImage(this.washCanvas, 0, 0)
    ctx.restore()
  }

  private drawNucleus(map: L.Map, clusters: FlowCluster[]) {
    if (!this.ctx) return
    const ctx = this.ctx
    const zoom = map.getZoom()
    const baseLength = zoom >= 15 ? 20 : zoom >= 13 ? 26 : 32

    clusters.forEach(cluster => {
      if (cluster.points.length < 3) return
      const center = cluster.centroid
      const seed = this.hash(cluster.id)
      const rng = this.lcg(seed)
      const count = Math.min(18, 8 + cluster.points.length * 2)

      for (let i = 0; i < count; i++) {
        const angle = rng() * Math.PI * 2
        const length = baseLength * (0.6 + rng() * 0.8)
        const midLen = length * (0.5 + rng() * 0.2)
        const jitter = 3 + rng() * 4

        const start = { x: center.x, y: center.y }
        const mid = {
          x: center.x + Math.cos(angle) * midLen + Math.cos(angle + Math.PI / 2) * jitter,
          y: center.y + Math.sin(angle) * midLen + Math.sin(angle + Math.PI / 2) * jitter
        }
        const end = {
          x: center.x + Math.cos(angle) * length + Math.cos(angle - Math.PI / 2) * jitter * 0.6,
          y: center.y + Math.sin(angle) * length + Math.sin(angle - Math.PI / 2) * jitter * 0.6
        }

        ctx.save()
        ctx.beginPath()
        ctx.moveTo(start.x, start.y)
        ctx.lineTo(mid.x, mid.y)
        ctx.lineTo(end.x, end.y)
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.lineWidth = 0.6 + rng() * 0.6
        ctx.strokeStyle = this.withAlpha(this.color, 0.2)
        ctx.shadowColor = this.withAlpha(this.color, 0.2)
        ctx.shadowBlur = 6
        ctx.stroke()
        ctx.restore()
      }
    })
  }

  private drawRibbons(map: L.Map, edges: FlowEdge[]) {
    if (!this.ctx) return
    const ctx = this.ctx
    const zoom = map.getZoom()
    const maxDistance = this.clusterDistance

    edges.forEach(edge => {
      const distanceFade = Math.max(0.25, 1 - edge.distance / maxDistance)
      const widthBase = zoom >= 15 ? 1.2 : zoom >= 13 ? 2.0 : 3.2
      const tierBoost = edge.tier === 'macro' ? 1.7 : 1.0
      const strength = Math.min(1, 0.7 + distanceFade * 0.9) * tierBoost
      const baseAlpha = edge.isGhost ? 0.45 : edge.tier === 'macro' ? 0.95 : 0.8

      const basePoints = this.buildRibbonPath(edge)
      if (basePoints.length < 2) return

      const seed = this.hash(edge.id)
      const dashOffset = -(seed % 60)

      const sideA = this.offsetPath(basePoints, 3.2 * strength)
      const sideB = this.offsetPath(basePoints, -2.8 * strength)

      this.strokeRibbon(ctx, sideA, widthBase * (3.6 + strength), baseAlpha * 0.2, 14)
      this.strokeRibbon(ctx, sideB, widthBase * (3.0 + strength), baseAlpha * 0.22, 12)
      this.strokeRibbon(ctx, basePoints, widthBase * (2.6 + strength), baseAlpha * 0.3, 10)
      this.strokeRibbon(ctx, basePoints, widthBase * (1.7 + strength), baseAlpha * 0.42, 6)
      const dash = edge.isGhost ? [4, 14] : [6, 10]
      this.strokeRibbon(ctx, basePoints, widthBase * (1.1 + strength * 0.4), baseAlpha * 0.62, 2, dash, dashOffset)
      this.strokeRibbon(ctx, basePoints, widthBase * (0.7 + strength * 0.4), baseAlpha * 0.35, 1.2, [2, 16], dashOffset * 0.5)
    })
  }

  private drawNodes(map: L.Map, clusters: FlowCluster[]) {
    if (!this.ctx) return
    const ctx = this.ctx
    const zoom = map.getZoom()
    const size = zoom >= 16 ? 7 : 6

    ctx.save()
    ctx.fillStyle = this.withAlpha(this.color, 0.9)
    ctx.strokeStyle = this.withAlpha('#ffffff', 0.9)
    ctx.lineWidth = 1

    clusters.forEach(cluster => {
      cluster.points.forEach(point => {
        ctx.save()
        ctx.translate(point.x, point.y)
        ctx.rotate(Math.PI / 4)
        ctx.beginPath()
        ctx.rect(-size / 2, -size / 2, size, size)
        ctx.fill()
        ctx.stroke()
        ctx.restore()
      })
    })

    ctx.restore()
  }

  private buildRibbonPath(edge: FlowEdge): Array<{ x: number; y: number }> {
    const p0 = edge.from
    const p3 = edge.to
    const dx = p3.x - p0.x
    const dy = p3.y - p0.y
    const length = Math.sqrt(dx * dx + dy * dy) || 1
    const nx = -dy / length
    const ny = dx / length

    const seed = this.hash(edge.id)
    const rng = this.lcg(seed)
    const bend = (rng() - 0.5) * length * (edge.tier === 'macro' ? 0.5 : 0.38)

    const c1 = {
      x: p0.x + dx * 0.33 + nx * bend,
      y: p0.y + dy * 0.33 + ny * bend
    }
    const c2 = {
      x: p0.x + dx * 0.66 - nx * bend,
      y: p0.y + dy * 0.66 - ny * bend
    }

    const steps = Math.max(26, Math.round(length / 12))
    const points: Array<{ x: number; y: number }> = []
    const noiseScale = Math.min(28, Math.max(10, length * 0.1))
    const freq = (edge.tier === 'macro' ? 2.1 : 2.6) + rng() * 3.4
    const phase = rng() * Math.PI * 2

    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const base = this.cubicBezier(p0, c1, c2, p3, t)
      const wave = (Math.sin(t * Math.PI * freq + phase) + 0.45 * Math.sin(t * Math.PI * (freq * 2.4) + phase))
      const falloff = Math.sin(Math.PI * t)
      const offset = wave * noiseScale * falloff

      points.push({
        x: base.x + nx * offset,
        y: base.y + ny * offset
      })
    }

    return points
  }

  private offsetPath(points: Array<{ x: number; y: number }>, offset: number) {
    if (offset == 0) return points
    const result: Array<{ x: number; y: number }> = []
    for (let i = 0; i < points.length; i++) {
      const prev = points[Math.max(0, i - 1)]
      const next = points[Math.min(points.length - 1, i + 1)]
      const dx = next.x - prev.x
      const dy = next.y - prev.y
      const len = Math.hypot(dx, dy) || 1
      const nx = -dy / len
      const ny = dx / len
      result.push({
        x: points[i].x + nx * offset,
        y: points[i].y + ny * offset
      })
    }
    return result
  }

  private strokeRibbon(
    ctx: CanvasRenderingContext2D,
    points: Array<{ x: number; y: number }>,
    width: number,
    alpha: number,
    blur: number,
    dash?: number[],
    dashOffset?: number
  ) {
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(points[0].x, points[0].y)
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y)
    }
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = width
    ctx.strokeStyle = this.withAlpha(this.color, alpha)
    ctx.globalAlpha = 1
    ctx.shadowColor = this.withAlpha(this.color, alpha * 0.7)
    ctx.shadowBlur = blur
    if (dash && dash.length > 0) {
      ctx.setLineDash(dash)
      ctx.lineDashOffset = dashOffset ?? 0
    } else {
      ctx.setLineDash([])
    }
    ctx.stroke()
    ctx.restore()
  }

  private cubicBezier(
    p0: { x: number; y: number },
    p1: { x: number; y: number },
    p2: { x: number; y: number },
    p3: { x: number; y: number },
    t: number
  ) {
    const u = 1 - t
    const tt = t * t
    const uu = u * u
    const uuu = uu * u
    const ttt = tt * t

    return {
      x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
      y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y
    }
  }

  private hash(value: string) {
    let hash = 2166136261
    for (let i = 0; i < value.length; i++) {
      hash ^= value.charCodeAt(i)
      hash = (hash * 16777619) >>> 0
    }
    return hash
  }

  private lcg(seed: number) {
    let state = seed >>> 0
    return () => {
      state = (1664525 * state + 1013904223) >>> 0
      return state / 4294967295
    }
  }

  private withAlpha(color: string, alpha: number) {
    if (color.startsWith('rgba')) return color
    const hex = color.replace('#', '')
    const value = hex.length === 3
      ? hex.split('').map(ch => ch + ch).join('')
      : hex
    const r = parseInt(value.slice(0, 2), 16)
    const g = parseInt(value.slice(2, 4), 16)
    const b = parseInt(value.slice(4, 6), 16)
    return `rgba(${r}, ${g}, ${b}, ${alpha})`
  }

  private computeCentroid(map: L.Map, points: FlowPoint[], index: number) {
    const total = points.length || 1
    const sum = points.reduce(
      (acc, point) => {
        acc.lat += point.lat
        acc.lng += point.lng
        return acc
      },
      { lat: 0, lng: 0 }
    )
    const lat = sum.lat / total
    const lng = sum.lng / total
    const pixel = map.latLngToContainerPoint([lat, lng])
    return {
      id: `centroid-${index}`,
      lat,
      lng,
      x: pixel.x,
      y: pixel.y,
      isGhost: false
    }
  }
}

export default function FlowCanvasOverlay({
  experiences,
  mode,
  color = '#5C7A4A',
  clusterDistance = 520,
  neighbors = 5
}: FlowCanvasOverlayProps) {
  const map = useMap()
  const layerRef = useRef<FlowCanvasLayer | null>(null)

  useEffect(() => {
    if (!map) return
    if (!layerRef.current) {
      layerRef.current = new FlowCanvasLayer()
      layerRef.current.addTo(map)
    }

    return () => {
      if (layerRef.current) {
        layerRef.current.remove()
        layerRef.current = null
      }
    }
  }, [map])

  useEffect(() => {
    if (!layerRef.current) return
    layerRef.current.setData(experiences, {
      mode,
      color,
      clusterDistance,
      neighbors
    })
  }, [experiences, mode, color, clusterDistance, neighbors])

  return null
}
