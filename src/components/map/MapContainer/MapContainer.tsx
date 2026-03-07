import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MapContainer as LeafletMapContainer, Pane, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { db, type LocalExperienceRecord } from '../../../services/offline/db'
import { CATEGORIES, type ExperienceCategory } from '../../../types/category'
import { TEMPORALITIES, type TemporalityType } from '../../../types/temporality'
import type { ValidationStatus } from '../../../types/experience'
import { loadTestExperiences } from '../../../utils/loadTestData'
import { DEMO_PRESETS, type DemoPresetKey } from '../../../utils/demoPresets'
import { boundsFromPoints, haversineKm } from '../../../utils/geo'
import { experienceIconMap, renderIconSvg } from '../../../ui/icons'
import ExperienceMarker from '../ExperienceMarker'
import NodeMarker from '../NodeMarker'
import RelationsLayer from '../RelationsLayer/RelationsLayer'
import ClusterListSheet from '../ClusterListSheet/ClusterListSheet'
import { useLanguage } from '../../../hooks/useLanguage'
import styles from './MapContainer.module.css'

interface MapBounds {
  north: number
  south: number
  east: number
  west: number
}

interface MapContainerProps {
  onAddExperience?: () => void
  initialCenter?: [number, number]
  onZoomChange?: (zoom: number) => void
  onBoundsChange?: (bounds: MapBounds) => void
}

const LAST_VIEW_KEY = 'guardianes-last-map-view'
const CITY_RADIUS_KM = 30
const DEFAULT_CENTER: [number, number] = [-36.8270, -73.0503]

const DEV_PRESETS: Array<{ key: DemoPresetKey; label: string }> = [
  { key: 'concepcion', label: 'Concepcion' },
  { key: 'iquique', label: 'Iquique' },
  { key: 'vancouver', label: 'Vancouver' }
]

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

function LegendNodeIcon({ categoryId, color }: { categoryId: ExperienceCategory; color: string }) {
  const raw = renderIconSvg(experienceIconMap[categoryId], 24, 2)
  const body = extractSvgBody(raw)
  const viewBox = extractViewBox(raw)
  const viewBoxSize = Math.max(viewBox.width, viewBox.height)
  const iconSize = 12.4
  const scale = iconSize / viewBoxSize
  const center = 12

  return (
    <svg className={styles.legendNode} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <filter id="legend-diamond-blur" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="1.2" />
        </filter>
      </defs>
      <rect
        x="1.92"
        y="1.92"
        width="20.16"
        height="20.16"
        rx="4.2"
        ry="4.2"
        transform="rotate(45 12 12)"
        fill={color}
        opacity="0.35"
        filter="url(#legend-diamond-blur)"
      />
      <rect
        x="4.08"
        y="4.08"
        width="15.84"
        height="15.84"
        rx="3.7"
        ry="3.7"
        transform="rotate(45 12 12)"
        fill={color}
        opacity="0.95"
      />
      <g
        transform={`translate(${center} ${center}) scale(${scale}) translate(-${viewBox.minX + viewBox.width / 2} -${viewBox.minY + viewBox.height / 2})`}
        fill="none"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        dangerouslySetInnerHTML={{ __html: body }}
      />
    </svg>
  )
}

function LegendGhostIcon() {
  return (
    <svg className={styles.legendNode} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <filter id="legend-ghost-blur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.4" />
        </filter>
      </defs>
      <rect
        x="1.92"
        y="1.92"
        width="20.16"
        height="20.16"
        rx="4.2"
        ry="4.2"
        transform="rotate(45 12 12)"
        fill="rgba(180, 180, 180, 0.18)"
        filter="url(#legend-ghost-blur)"
      />
      <rect
        x="4.08"
        y="4.08"
        width="15.84"
        height="15.84"
        rx="3.7"
        ry="3.7"
        transform="rotate(45 12 12)"
        fill="rgba(200, 200, 200, 0.55)"
      />
      <g stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round">
        <line x1="12" y1="8.2" x2="12" y2="15.8" />
        <line x1="8.6" y1="10.2" x2="15.4" y2="13.8" />
        <line x1="15.4" y1="10.2" x2="8.6" y2="13.8" />
      </g>
    </svg>
  )
}

function ZoomObserver({
  onZoom,
  onBoundsChange
}: {
  onZoom: (zoom: number) => void
  onBoundsChange?: (bounds: MapBounds) => void
}) {
  const map = useMapEvents({
    zoomend: () => {
      onZoom(map.getZoom())
      if (onBoundsChange) {
        const b = map.getBounds()
        onBoundsChange({ north: b.getNorth(), south: b.getSouth(), east: b.getEast(), west: b.getWest() })
      }
    },
    moveend: () => {
      onZoom(map.getZoom())
      if (onBoundsChange) {
        const b = map.getBounds()
        onBoundsChange({ north: b.getNorth(), south: b.getSouth(), east: b.getEast(), west: b.getWest() })
      }
    }
  })

  useEffect(() => {
    onZoom(map.getZoom())
    if (onBoundsChange) {
      const b = map.getBounds()
      onBoundsChange({ north: b.getNorth(), south: b.getSouth(), east: b.getEast(), west: b.getWest() })
    }
  }, [map, onZoom, onBoundsChange])

  return null
}

function InteractionObserver({ onInteract }: { onInteract: () => void }) {
  useMapEvents({
    movestart: onInteract,
    zoomstart: onInteract,
    dragstart: onInteract
  })

  return null
}

function MapViewPersistence() {
  const map = useMapEvents({
    moveend: () => {
      const center = map.getCenter()
      const view = { center: [center.lat, center.lng], zoom: map.getZoom() }
      window.localStorage.setItem(LAST_VIEW_KEY, JSON.stringify(view))
    },
    zoomend: () => {
      const center = map.getCenter()
      const view = { center: [center.lat, center.lng], zoom: map.getZoom() }
      window.localStorage.setItem(LAST_VIEW_KEY, JSON.stringify(view))
    }
  })

  return null
}

function PresetFocus({
  preset,
  experiences
}: {
  preset: DemoPresetKey | null
  experiences: LocalExperienceRecord[]
}) {
  const map = useMap()

  useEffect(() => {
    if (!import.meta.env.DEV) return
    if (!preset) return
    if (experiences.length === 0) return
    map.fitBounds(boundsFromPoints(experiences), { padding: [40, 40], maxZoom: 12, animate: false })
  }, [map, preset, experiences])

  return null
}

type ClusterBucket = {
  id: string
  position: [number, number]
  items: LocalExperienceRecord[]
  dominantCategory: ExperienceCategory
  secondaryCategories: ExperienceCategory[]
}

type ValidationFilter = 'all' | ValidationStatus
type CategoryFilter = 'all' | ExperienceCategory
type TemporalityFilter = 'all' | TemporalityType

function getClusterDistancePx(zoom: number) {
  if (zoom >= 15) return 70
  if (zoom >= 13) return 90
  return 120
}

function buildClusters(
  experiences: LocalExperienceRecord[],
  map: L.Map,
  zoom: number,
  bounds: L.LatLngBounds | null
): ClusterBucket[] {
  const cellSize = getClusterDistancePx(zoom)
  const buckets = new Map<string, LocalExperienceRecord[]>()
  const paddedBounds = bounds ? bounds.pad(0.2) : null

  experiences.forEach((experience) => {
    const latlng = L.latLng(experience.latitude, experience.longitude)
    if (paddedBounds && !paddedBounds.contains(latlng)) return
    // Clusterizamos por pixeles para mantener densidad estable en distintos zooms.
    const point = map.project(latlng, zoom)
    const key = `${Math.floor(point.x / cellSize)}:${Math.floor(point.y / cellSize)}`
    const bucket = buckets.get(key)
    if (bucket) {
      bucket.push(experience)
    } else {
      buckets.set(key, [experience])
    }
  })

  return Array.from(buckets.entries()).map(([key, items]) => {
    const counts = new Map<ExperienceCategory, number>()
    let latSum = 0
    let lngSum = 0
    const ids = items.map((item) => item.localId).sort()

    items.forEach((item) => {
      latSum += item.latitude
      lngSum += item.longitude
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1)
    })

    const sortedCategories = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([categoryId]) => categoryId)

    const dominantCategory = sortedCategories[0] ?? items[0].category
    const secondaryCategories = sortedCategories.filter((cat) => cat !== dominantCategory).slice(0, 3)

    return {
      id: `cluster:${key}:${ids.join('|')}`,
      position: [latSum / items.length, lngSum / items.length],
      items,
      dominantCategory,
      secondaryCategories
    }
  })
}

function ClusteredMarkers({
  experiences,
  zoom,
  pulsingNodeId,
  onClusterClick
}: {
  experiences: LocalExperienceRecord[]
  zoom: number
  pulsingNodeId?: string | null
  onClusterClick?: (cluster: ClusterBucket) => void
}) {
  const map = useMap()
  const [viewportVersion, setViewportVersion] = useState(0)

  useMapEvents({
    zoomend: () => setViewportVersion((prev) => prev + 1),
    moveend: () => setViewportVersion((prev) => prev + 1)
  })

  const bounds = useMemo(() => {
    void zoom
    void viewportVersion
    return map.getBounds()
  }, [map, viewportVersion, zoom])

  const clusters = useMemo(() => buildClusters(experiences, map, zoom, bounds), [experiences, map, zoom, bounds])

  return (
    <>
      {clusters.map((cluster) => {
        if (cluster.items.length === 1) {
          return (
            <ExperienceMarker
              key={cluster.items[0].localId}
              experience={cluster.items[0]}
              zoom={zoom}
              isPulsing={pulsingNodeId === cluster.items[0].localId}
            />
          )
        }

        return (
          <NodeMarker
            key={cluster.id}
            position={cluster.position}
            categoryId={cluster.dominantCategory}
            localId={cluster.id}
            zoom={zoom}
            variant="cluster"
            clusterCount={cluster.items.length}
            secondaryCategories={cluster.secondaryCategories}
            interactive={true}
            onClick={onClusterClick ? () => onClusterClick(cluster) : undefined}
          />
        )
      })}
    </>
  )
}

function getLastMapView(): { center: [number, number]; zoom: number } | null {
  if (typeof window === 'undefined') return null
  const raw = window.localStorage.getItem(LAST_VIEW_KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw)
    if (!parsed?.center || typeof parsed.zoom !== 'number') return null
    const center = parsed.center as [number, number]
    return { center, zoom: parsed.zoom }
  } catch {
    return null
  }
}

function focusPreset(map: L.Map | null, preset: DemoPresetKey) {
  if (!map) return
  const points = DEMO_PRESETS[preset]
  if (!points || points.length === 0) return
  map.fitBounds(boundsFromPoints(points), { padding: [40, 40], maxZoom: 12, animate: false })
}

export default function MapContainer({ onAddExperience, initialCenter, onZoomChange, onBoundsChange }: MapContainerProps) {
  const { language, toggleLanguage } = useLanguage()
  const [experiences, setExperiences] = useState<LocalExperienceRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const [zoomLevel, setZoomLevel] = useState(14)
  const [relationsEnabled, setRelationsEnabled] = useState(false)
  const [validationFilter, setValidationFilter] = useState<ValidationFilter>('all')
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all')
  const [temporalityFilter, setTemporalityFilter] = useState<TemporalityFilter>('all')
  const [selectedCluster, setSelectedCluster] = useState<ClusterBucket | null>(null)
  const [isInsightsOpen, setIsInsightsOpen] = useState(false)
  const [pulsingNodeId, setPulsingNodeId] = useState<string | null>(null)
  const lastInteractionRef = useRef(Date.now())
  const mapRef = useRef<L.Map | null>(null)
  const pulseIndexRef = useRef(0)
  const didSmartStartRef = useRef(false)
  const [isLegendOpen, setIsLegendOpen] = useState(() => {
    if (typeof window === 'undefined') return true
    return !window.matchMedia('(max-width: 640px)').matches
  })

  const presetFromQuery = useMemo(() => {
    if (typeof window === 'undefined') return null
    const params = new URLSearchParams(window.location.search)
    const preset = params.get('preset') as DemoPresetKey | null
    if (!preset) return null
    return preset in DEMO_PRESETS ? preset : null
  }, [])

  const [activePreset, setActivePreset] = useState<DemoPresetKey | null>(presetFromQuery)

  const labels = useMemo(() => {
    return language === 'es'
      ? {
        loading: 'Cargando memorias del territorio...',
        emptyTitle: 'El territorio espera tus historias',
        emptyText: 'Aún no hay experiencias registradas aquí.',
        emptyTextLine: 'Sé el primero en compartir un momento con este lugar.',
        emptyButton: 'Registrar experiencia',
        legendTitle: 'Tipos de experiencia',
        relationsOn: 'Ocultar relaciones',
        relationsOff: 'Ver relaciones',
        memories: 'Memorias',
        memorySingular: 'memoria',
        memoryPlural: 'memorias',
        filteredFrom: 'de',
        activeNow: (count: number) => `${count} registros en los últimos 30 días`,
        validationFilterTitle: 'Validación',
        validationAll: 'Todos',
        validationNew: 'Nuevos',
        validationReviewed: 'Revisados',
        validationValidated: 'Validados',
        categoryFilterTitle: 'Categoría',
        categoryFilterAll: 'Todas',
        temporalityFilterTitle: 'Temporalidad',
        temporalityFilterAll: 'Todas',
        monthlySummaryTitle: 'Síntesis mensual',
        monthlyThreats: 'Amenazas',
        monthlyCare: 'Cuidados',
        monthlyChanges: 'Cambios',
        monthlyValidatedShare: 'Validación',
        monthlyNoData: 'Aún no hay registros este mes con este filtro.',
        exportWord: 'Exportar Word',
        exportPdf: 'Exportar PDF',
        insightsOpen: 'Panel',
        insightsClose: 'Cerrar',
        presetLabel: 'Preset'
      }
      : {
        loading: 'Loading memories from the territory...',
        emptyTitle: 'The territory awaits your stories',
        emptyText: 'There are no experiences registered here yet.',
        emptyTextLine: 'Be the first to share a moment with this place.',
        emptyButton: 'Add experience',
        legendTitle: 'Experience types',
        relationsOn: 'Hide relations',
        relationsOff: 'Show relations',
        memories: 'Memories',
        memorySingular: 'memory',
        memoryPlural: 'memories',
        filteredFrom: 'of',
        activeNow: (count: number) => `${count} records in the last 30 days`,
        validationFilterTitle: 'Validation',
        validationAll: 'All',
        validationNew: 'New',
        validationReviewed: 'Reviewed',
        validationValidated: 'Validated',
        categoryFilterTitle: 'Category',
        categoryFilterAll: 'All',
        temporalityFilterTitle: 'Temporality',
        temporalityFilterAll: 'All',
        monthlySummaryTitle: 'Monthly synthesis',
        monthlyThreats: 'Threats',
        monthlyCare: 'Care practices',
        monthlyChanges: 'Changes',
        monthlyValidatedShare: 'Validated',
        monthlyNoData: 'No records yet this month under this filter.',
        exportWord: 'Export Word',
        exportPdf: 'Export PDF',
        insightsOpen: 'Panel',
        insightsClose: 'Close',
        presetLabel: 'Preset'
      }
  }, [language])

  const defaultCenter = DEFAULT_CENTER
  const vectorRenderer = useMemo(() => L.svg({ padding: 0.5 }), [])
  const validationOptions: Array<{ id: ValidationFilter; label: string }> = useMemo(() => ([
    { id: 'all', label: labels.validationAll },
    { id: 'new', label: labels.validationNew },
    { id: 'reviewed', label: labels.validationReviewed },
    { id: 'validated', label: labels.validationValidated }
  ]), [labels.validationAll, labels.validationNew, labels.validationReviewed, labels.validationValidated])

  const categoryOptions: Array<{ id: CategoryFilter; label: string }> = useMemo(() => ([
    { id: 'all', label: labels.categoryFilterAll },
    ...Object.values(CATEGORIES).map((category) => ({
      id: category.id,
      label: language === 'es' ? category.colloquialLabel : category.colloquialLabelEn
    }))
  ]), [labels.categoryFilterAll, language])

  const temporalityOptions: Array<{ id: TemporalityFilter; label: string }> = useMemo(() => ([
    { id: 'all', label: labels.temporalityFilterAll },
    ...Object.values(TEMPORALITIES).map((temporality) => ({
      id: temporality.id,
      label: language === 'es' ? temporality.label : temporality.labelEn
    }))
  ]), [labels.temporalityFilterAll, language])

  const filteredExperiences = useMemo(() => {
    return experiences.filter((experience) => {
      if (validationFilter !== 'all' && (experience.validationStatus ?? 'new') !== validationFilter) return false
      if (categoryFilter !== 'all' && experience.category !== categoryFilter) return false
      if (temporalityFilter !== 'all' && experience.temporalityType !== temporalityFilter) return false
      return true
    })
  }, [categoryFilter, experiences, temporalityFilter, validationFilter])

  const monthlySummary = useMemo(() => {
    const now = new Date()
    const month = now.getMonth()
    const year = now.getFullYear()
    const monthItems = filteredExperiences.filter((experience) => {
      const createdAt = new Date(experience.createdAt)
      return createdAt.getMonth() === month && createdAt.getFullYear() === year
    })

    const threats = monthItems.filter((experience) => experience.category === 'amenaza').length
    const care = monthItems.filter((experience) => experience.category === 'practica_cuidado').length
    const changes = monthItems.filter((experience) => experience.category === 'cambio').length
    const validated = monthItems.filter((experience) => (experience.validationStatus ?? 'new') === 'validated').length
    const validatedPct = monthItems.length > 0
      ? Math.round((validated / monthItems.length) * 100)
      : 0
    const monthLabel = new Intl.DateTimeFormat(language === 'es' ? 'es-CL' : 'en-US', {
      month: 'long',
      year: 'numeric'
    }).format(now)

    const categoryCounts = Object.values(CATEGORIES).map((category) => ({
      label: language === 'es' ? category.label : category.labelEn,
      count: monthItems.filter((experience) => experience.category === category.id).length
    })).filter((entry) => entry.count > 0)

    const temporalityCounts = Object.values(TEMPORALITIES).map((temporality) => ({
      label: language === 'es' ? temporality.label : temporality.labelEn,
      count: monthItems.filter((experience) => experience.temporalityType === temporality.id).length
    })).filter((entry) => entry.count > 0)

    return {
      total: monthItems.length,
      threats,
      care,
      changes,
      validatedPct,
      monthLabel,
      monthItems,
      categoryCounts,
      temporalityCounts
    }
  }, [filteredExperiences, language])

  const recentActivityCount = useMemo(() => {
    const threshold = Date.now() - (30 * 24 * 60 * 60 * 1000)
    return filteredExperiences.filter((experience) => new Date(experience.createdAt).getTime() >= threshold).length
  }, [filteredExperiences])

  const buildSummaryHtml = useCallback((printMode: boolean) => {
    const summaryRows = [
      `${labels.monthlyThreats}: ${monthlySummary.threats}`,
      `${labels.monthlyCare}: ${monthlySummary.care}`,
      `${labels.monthlyChanges}: ${monthlySummary.changes}`,
      `${labels.monthlyValidatedShare}: ${monthlySummary.validatedPct}%`
    ]
    const categoryRows = monthlySummary.categoryCounts.length > 0
      ? monthlySummary.categoryCounts.map((row) => `<li>${row.label}: ${row.count}</li>`).join('')
      : `<li>${labels.monthlyNoData}</li>`
    const temporalityRows = monthlySummary.temporalityCounts.length > 0
      ? monthlySummary.temporalityCounts.map((row) => `<li>${row.label}: ${row.count}</li>`).join('')
      : `<li>${labels.monthlyNoData}</li>`
    const sampleItems = monthlySummary.monthItems
      .slice(0, 8)
      .map((item) => {
        const categoryLabel = language === 'es'
          ? CATEGORIES[item.category].colloquialLabel
          : CATEGORIES[item.category].colloquialLabelEn
        const status = item.validationStatus ?? 'new'
        const validationLabel = status === 'validated'
          ? labels.validationValidated
          : status === 'reviewed'
            ? labels.validationReviewed
            : labels.validationNew
        return `<li><strong>${categoryLabel}</strong> · ${item.locationName ?? `${item.latitude.toFixed(4)}, ${item.longitude.toFixed(4)}`} · ${validationLabel}</li>`
      }).join('')

    return `<!doctype html>
<html lang="${language}">
<head>
  <meta charset="utf-8" />
  <title>${labels.monthlySummaryTitle}</title>
  <style>
    body { font-family: Georgia, serif; margin: 32px; color: #1f1f1f; }
    h1 { font-size: 24px; margin-bottom: 0; }
    .meta { color: #666; margin: 8px 0 24px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-top: 14px; }
    .card { border: 1px solid #ddd; border-radius: 10px; padding: 12px 14px; }
    ul { margin: 8px 0 0 18px; padding: 0; }
    li { margin: 4px 0; }
    .summary { margin: 0; }
    ${printMode ? '' : '.actions { margin-top: 24px; }'}
  </style>
</head>
<body>
  <h1>${labels.monthlySummaryTitle}</h1>
  <p class="meta">${monthlySummary.monthLabel} · ${filteredExperiences.length} ${labels.memoryPlural}</p>
  <div class="card">
    <p class="summary">${summaryRows.join(' · ')}</p>
  </div>
  <div class="grid">
    <div class="card">
      <h3>${labels.categoryFilterTitle}</h3>
      <ul>${categoryRows}</ul>
    </div>
    <div class="card">
      <h3>${labels.temporalityFilterTitle}</h3>
      <ul>${temporalityRows}</ul>
    </div>
  </div>
  <div class="card" style="margin-top: 16px;">
    <h3>${labels.legendTitle}</h3>
    <ul>${sampleItems || `<li>${labels.monthlyNoData}</li>`}</ul>
  </div>
</body>
</html>`
  }, [filteredExperiences.length, labels, language, monthlySummary])

  const handleExportWord = useCallback(() => {
    const html = buildSummaryHtml(false)
    const blob = new Blob(['\ufeff', html], {
      type: 'application/msword;charset=utf-8'
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `guardianes-summary-${monthlySummary.monthLabel.replace(/\s+/g, '-').toLowerCase()}.doc`
    link.click()
    URL.revokeObjectURL(url)
  }, [buildSummaryHtml, monthlySummary.monthLabel])

  const handleExportPdf = useCallback(() => {
    const html = buildSummaryHtml(true)
    const popup = window.open('', '_blank', 'noopener,noreferrer,width=980,height=720')
    if (!popup) return
    popup.document.open()
    popup.document.write(html)
    popup.document.close()
    popup.focus()
    popup.print()
  }, [buildSummaryHtml])

  useEffect(() => {
    if (filteredExperiences.length === 0) {
      setSelectedCluster(null)
      setPulsingNodeId(null)
    }
  }, [filteredExperiences.length])

  const loadExperiences = useCallback(async () => {
    setIsLoading(true)
    try {
      const allExperiences = await db.experiences
        .filter((exp) => !exp.deletedAt)
        .toArray()
      setExperiences(allExperiences)
    } catch (error) {
      console.error('Error loading experiences:', error)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadExperiences()
  }, [loadExperiences])

  useEffect(() => {
    if (!import.meta.env.DEV) return
    if (experiences.length > 0) return
    const intervalId = window.setInterval(() => {
      void loadExperiences()
    }, 1500)
    return () => window.clearInterval(intervalId)
  }, [experiences.length, loadExperiences])

  useEffect(() => {
    if (!import.meta.env.DEV) return
    if (experiences.length > 0) return
    if (!presetFromQuery) return
    void loadTestExperiences({ preset: presetFromQuery, force: true }).then(() => {
      void loadExperiences().then(() => {
        focusPreset(mapRef.current, presetFromQuery)
      })
    })
  }, [experiences.length, loadExperiences, presetFromQuery])

  useEffect(() => {
    if (!import.meta.env.DEV) return
    if (!activePreset) return
    if (experiences.length === 0) return
    focusPreset(mapRef.current, activePreset)
  }, [activePreset, experiences.length])

  useEffect(() => {
    if (isLoading) return
    if (!mapRef.current) return
    if (didSmartStartRef.current) return

    const map = mapRef.current
    didSmartStartRef.current = true

    if (import.meta.env.DEV && activePreset) {
      focusPreset(map, activePreset)
      return
    }

    const lastView = getLastMapView()

    const fallbackToStoredOrData = () => {
      if (lastView) {
        map.setView(lastView.center, lastView.zoom, { animate: false })
        return
      }
      if (experiences.length > 0) {
        map.fitBounds(boundsFromPoints(experiences), { padding: [40, 40], maxZoom: 12, animate: false })
        return
      }
      if (initialCenter) {
        map.setView(initialCenter, 14, { animate: false })
        return
      }
      map.setView(defaultCenter, 12, { animate: false })
    }

    const handleLocation = (lat: number, lng: number) => {
      if (experiences.length === 0) {
        fallbackToStoredOrData()
        return
      }

      const nearby = experiences.filter((exp) => {
        const distance = haversineKm(lat, lng, exp.latitude, exp.longitude)
        return distance <= CITY_RADIUS_KM
      })

      if (nearby.length > 0) {
        map.fitBounds(boundsFromPoints(nearby), { padding: [40, 40], maxZoom: 13, animate: false })
        return
      }

      const nearest = experiences.reduce((closest, exp) => {
        const distance = haversineKm(lat, lng, exp.latitude, exp.longitude)
        if (!closest) {
          return { exp, distance }
        }
        return distance < closest.distance ? { exp, distance } : closest
      }, null as null | { exp: LocalExperienceRecord; distance: number })

      if (nearest) {
        map.setView([nearest.exp.latitude, nearest.exp.longitude], 12, { animate: false })
      } else {
        fallbackToStoredOrData()
      }
    }

    if (!navigator.geolocation) {
      fallbackToStoredOrData()
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        handleLocation(position.coords.latitude, position.coords.longitude)
      },
      () => {
        fallbackToStoredOrData()
      },
      { enableHighAccuracy: false, timeout: 3000, maximumAge: 60000 }
    )
  }, [activePreset, defaultCenter, experiences, initialCenter, isLoading])

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const lowPower = window.matchMedia('(max-width: 640px)').matches
      || (navigator.hardwareConcurrency || 4) <= 4
    const intervalMs = lowPower ? 20000 : 12000

    const intervalId = window.setInterval(() => {
      if (selectedCluster) return
      if (Date.now() - lastInteractionRef.current < 5000) return
      const map = mapRef.current
      if (!map) return
      const bounds = map.getBounds().pad(0.15)
      const visible = filteredExperiences.filter((exp) => bounds.contains([exp.latitude, exp.longitude]))
      if (visible.length === 0) return
      const index = pulseIndexRef.current % visible.length
      pulseIndexRef.current += 1
      const nextId = visible[index].localId
      setPulsingNodeId(nextId)
      window.setTimeout(() => {
        setPulsingNodeId((current) => (current === nextId ? null : current))
      }, 1100)
    }, intervalMs)

    return () => window.clearInterval(intervalId)
  }, [filteredExperiences, selectedCluster])

  if (isLoading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loadingPulse} />
        <p className={styles.loadingText}>{labels.loading}</p>
      </div>
    )
  }

  return (
    <div className={styles.container}>
      <LeafletMapContainer
        center={defaultCenter}
        zoom={14}
        className={styles.map}
        scrollWheelZoom={true}
        zoomControl={false}
        renderer={vectorRenderer}
        preferCanvas={true}
        ref={(mapInstance) => {
          mapRef.current = mapInstance
        }}
      >
        {/* Mapa base Stamen Toner Lite (via Stadia Maps) - mas suave */}
        <TileLayer
          attribution='&copy; <a href="https://stadiamaps.com/" target="_blank">Stadia Maps</a> &copy; <a href="https://stamen.com/" target="_blank">Stamen Design</a> &copy; <a href="https://openmaptiles.org/" target="_blank">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>'
          url="https://tiles.stadiamaps.com/tiles/stamen_toner_lite/{z}/{x}/{y}{r}.png"
          opacity={0.6}
        />

        <ZoomObserver
          onZoom={(zoom) => {
            setZoomLevel(zoom)
            onZoomChange?.(zoom)
          }}
          onBoundsChange={onBoundsChange}
        />
        <InteractionObserver onInteract={() => {
          lastInteractionRef.current = Date.now()
          setPulsingNodeId(null)
          setIsInsightsOpen(false)
        }} />
        <MapViewPersistence />
        <PresetFocus preset={activePreset} experiences={experiences} />

        <Pane name="relations" className={styles.relationsPane} style={{ zIndex: 320 }}>
          <RelationsLayer experiences={filteredExperiences} zoom={zoomLevel} enabled={relationsEnabled} />
        </Pane>

        <ClusteredMarkers
          experiences={filteredExperiences}
          zoom={zoomLevel}
          pulsingNodeId={pulsingNodeId}
          onClusterClick={(cluster) => {
            setSelectedCluster(cluster)
            setPulsingNodeId(null)
          }}
        />
      </LeafletMapContainer>

      <ClusterListSheet
        open={selectedCluster !== null}
        items={selectedCluster?.items ?? []}
        onClose={() => setSelectedCluster(null)}
        onSelect={(item) => {
          const map = mapRef.current
          if (map) {
            const targetZoom = Math.max(15, map.getZoom())
            map.setView([item.latitude, item.longitude], targetZoom, { animate: true })
          }
          setSelectedCluster(null)
        }}
      />

      {experiences.length === 0 && (
        <div className={styles.emptyOverlay}>
          <div className={styles.emptyContent}>
            <div className={styles.emptyIcon}>*</div>
            <h2 className={styles.emptyTitle}>{labels.emptyTitle}</h2>
            <p className={styles.emptyText}>
              {labels.emptyText}
              <br />
              {labels.emptyTextLine}
            </p>
            {onAddExperience && (
              <button onClick={onAddExperience} className={styles.emptyButton}>
                {labels.emptyButton}
              </button>
            )}
          </div>
        </div>
      )}

      <div className={styles.topRightControls}>
        {experiences.length > 0 && (
          <>
            <div className={styles.counter}>
              <span className={styles.counterNumber}>{filteredExperiences.length}</span>
              <span className={styles.counterLabel}>
                {filteredExperiences.length === 1 ? labels.memorySingular : labels.memoryPlural}
                {filteredExperiences.length !== experiences.length && ` ${labels.filteredFrom} ${experiences.length}`}
              </span>
            </div>
            <div className={styles.activityChip}>
              {labels.activeNow(recentActivityCount)}
            </div>
          </>
        )}

        <button
          type="button"
          className={styles.mobileInsightsToggle}
          onClick={() => setIsInsightsOpen((prev) => !prev)}
          aria-expanded={isInsightsOpen}
        >
          {isInsightsOpen ? labels.insightsClose : labels.insightsOpen}
        </button>

        <div className={isInsightsOpen ? styles.desktopOnlyOpen : styles.desktopOnly}>
          <div className={styles.validationFilterCard}>
            <span className={styles.validationFilterTitle}>{labels.validationFilterTitle}</span>
            <div className={styles.validationFilterButtons}>
              {validationOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`${styles.validationFilterButton} ${validationFilter === option.id ? styles.validationFilterButtonActive : ''}`}
                  onClick={() => setValidationFilter(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className={isInsightsOpen ? styles.desktopOnlyOpen : styles.desktopOnly}>
          <div className={styles.filterSelectCard}>
            <span className={styles.validationFilterTitle}>{labels.categoryFilterTitle}</span>
            <select
              className={styles.filterSelect}
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value as CategoryFilter)}
            >
              {categoryOptions.map((option) => (
                <option key={`category-${option.id}`} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className={isInsightsOpen ? styles.desktopOnlyOpen : styles.desktopOnly}>
          <div className={styles.filterSelectCard}>
            <span className={styles.validationFilterTitle}>{labels.temporalityFilterTitle}</span>
            <select
              className={styles.filterSelect}
              value={temporalityFilter}
              onChange={(event) => setTemporalityFilter(event.target.value as TemporalityFilter)}
            >
              {temporalityOptions.map((option) => (
                <option key={`temporality-${option.id}`} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className={isInsightsOpen ? styles.desktopOnlyOpen : styles.desktopOnly}>
          <div className={styles.monthlySummaryCard}>
            <div className={styles.monthlySummaryHeader}>
              <span>{labels.monthlySummaryTitle}</span>
              <span className={styles.monthlySummaryMonth}>{monthlySummary.monthLabel}</span>
            </div>
            {monthlySummary.total === 0 ? (
              <p className={styles.monthlySummaryEmpty}>{labels.monthlyNoData}</p>
            ) : (
              <div className={styles.monthlySummaryStats}>
                <span>{labels.monthlyThreats}: {monthlySummary.threats}</span>
                <span>{labels.monthlyCare}: {monthlySummary.care}</span>
                <span>{labels.monthlyChanges}: {monthlySummary.changes}</span>
                <span>{labels.monthlyValidatedShare}: {monthlySummary.validatedPct}%</span>
              </div>
            )}
            <div className={styles.exportButtons}>
              <button type="button" className={styles.exportButton} onClick={handleExportWord}>
                {labels.exportWord}
              </button>
              <button type="button" className={styles.exportButton} onClick={handleExportPdf}>
                {labels.exportPdf}
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          className={`${styles.relationsToggle} ${isInsightsOpen ? styles.desktopOnlyOpen : styles.desktopOnly} ${relationsEnabled ? styles.relationsToggleActive : ''}`}
          onClick={() => setRelationsEnabled((prev) => !prev)}
        >
          {relationsEnabled ? labels.relationsOn : labels.relationsOff}
        </button>
        <button
          type="button"
          className={styles.languageToggle}
          onClick={toggleLanguage}
          aria-label={language === 'es' ? 'Cambiar idioma a inglés' : 'Switch language to Spanish'}
        >
          {language === 'es' ? 'ES' : 'EN'}
        </button>
        {import.meta.env.DEV && (
          <div className={`${styles.devPresetSwitcher} ${isInsightsOpen ? styles.desktopOnlyOpen : styles.desktopOnly}`}>
            <span className={styles.devPresetLabel}>{labels.presetLabel}</span>
            <div className={styles.devPresetButtons}>
              {DEV_PRESETS.map((preset) => (
                <button
                  key={preset.key}
                  type="button"
                  className={`${styles.devPresetButton} ${activePreset === preset.key ? styles.devPresetButtonActive : ''}`}
                  onClick={() => {
                    setActivePreset(preset.key)
                    void loadTestExperiences({ preset: preset.key, force: true }).then(() => {
                      void loadExperiences().then(() => {
                        focusPreset(mapRef.current, preset.key)
                      })
                    })
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className={`${styles.mobileInsightsPanel} ${isInsightsOpen ? styles.mobileInsightsPanelOpen : ''}`}>
          <button
            type="button"
            className={`${styles.relationsToggle} ${relationsEnabled ? styles.relationsToggleActive : ''}`}
            onClick={() => setRelationsEnabled((prev) => !prev)}
          >
            {relationsEnabled ? labels.relationsOn : labels.relationsOff}
          </button>

          <div className={styles.validationFilterCard}>
            <span className={styles.validationFilterTitle}>{labels.validationFilterTitle}</span>
            <div className={styles.validationFilterButtons}>
              {validationOptions.map((option) => (
                <button
                  key={`mobile-${option.id}`}
                  type="button"
                  className={`${styles.validationFilterButton} ${validationFilter === option.id ? styles.validationFilterButtonActive : ''}`}
                  onClick={() => setValidationFilter(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.filterSelectCard}>
            <span className={styles.validationFilterTitle}>{labels.categoryFilterTitle}</span>
            <select
              className={styles.filterSelect}
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value as CategoryFilter)}
            >
              {categoryOptions.map((option) => (
                <option key={`mobile-category-${option.id}`} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.filterSelectCard}>
            <span className={styles.validationFilterTitle}>{labels.temporalityFilterTitle}</span>
            <select
              className={styles.filterSelect}
              value={temporalityFilter}
              onChange={(event) => setTemporalityFilter(event.target.value as TemporalityFilter)}
            >
              {temporalityOptions.map((option) => (
                <option key={`mobile-temporality-${option.id}`} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.monthlySummaryCard}>
            <div className={styles.monthlySummaryHeader}>
              <span>{labels.monthlySummaryTitle}</span>
              <span className={styles.monthlySummaryMonth}>{monthlySummary.monthLabel}</span>
            </div>
            {monthlySummary.total === 0 ? (
              <p className={styles.monthlySummaryEmpty}>{labels.monthlyNoData}</p>
            ) : (
              <div className={styles.monthlySummaryStats}>
                <span>{labels.monthlyThreats}: {monthlySummary.threats}</span>
                <span>{labels.monthlyCare}: {monthlySummary.care}</span>
                <span>{labels.monthlyChanges}: {monthlySummary.changes}</span>
                <span>{labels.monthlyValidatedShare}: {monthlySummary.validatedPct}%</span>
              </div>
            )}
            <div className={styles.exportButtons}>
              <button type="button" className={styles.exportButton} onClick={handleExportWord}>
                {labels.exportWord}
              </button>
              <button type="button" className={styles.exportButton} onClick={handleExportPdf}>
                {labels.exportPdf}
              </button>
            </div>
          </div>

          {import.meta.env.DEV && (
            <div className={styles.devPresetSwitcher}>
              <span className={styles.devPresetLabel}>{labels.presetLabel}</span>
              <div className={styles.devPresetButtons}>
                {DEV_PRESETS.map((preset) => (
                  <button
                    key={`mobile-${preset.key}`}
                    type="button"
                    className={`${styles.devPresetButton} ${activePreset === preset.key ? styles.devPresetButtonActive : ''}`}
                    onClick={() => {
                      setActivePreset(preset.key)
                      void loadTestExperiences({ preset: preset.key, force: true }).then(() => {
                        void loadExperiences().then(() => {
                          focusPreset(mapRef.current, preset.key)
                          setIsInsightsOpen(false)
                        })
                      })
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className={`${styles.legend} ${isLegendOpen ? styles.legendOpen : styles.legendClosed}`}>
        <button
          type="button"
          className={styles.legendToggle}
          onClick={() => setIsLegendOpen((prev) => !prev)}
          aria-expanded={isLegendOpen}
        >
          <span>{labels.legendTitle}</span>
          <svg
            className={`${styles.legendChevron} ${isLegendOpen ? styles.legendChevronOpen : ''}`}
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <div className={styles.legendBody}>
          <p className={styles.legendTitle}>{labels.legendTitle}</p>
          <div className={styles.legendItems}>
            {Object.values(CATEGORIES).map((cat) => (
              <div key={cat.id} className={styles.legendItem}>
                <LegendNodeIcon categoryId={cat.id} color={cat.color} />
                <span className={styles.legendLabel}>{language === 'es' ? cat.label : cat.labelEn}</span>
              </div>
            ))}
          </div>
          <div className={styles.legendDivider} />
          <div className={styles.legendItem}>
            <LegendGhostIcon />
            <span className={styles.legendLabel}>{labels.memories}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
