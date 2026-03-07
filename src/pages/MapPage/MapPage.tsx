import { Suspense, lazy, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useOnline } from '../../hooks/useOnline'
import { useLanguage } from '../../hooks/useLanguage'
import '../../assets/styles/map.css'
import styles from './MapPage.module.css'

const MapContainer = lazy(() => import('../../components/map/MapContainer'))
const SynthesisPanel = lazy(() => import('../../components/SynthesisPanel/SynthesisPanel'))

interface MapBounds {
  north: number
  south: number
  east: number
  west: number
}

export default function MapPage() {
  const { isOnline } = useOnline()
  const { language } = useLanguage()
  const navigate = useNavigate()
  const [showSynthesis, setShowSynthesis] = useState(false)
  const [userPosition, setUserPosition] = useState<[number, number] | null>(null)
  const [mapZoom, setMapZoom] = useState<number>(13)
  const [mapBounds, setMapBounds] = useState<MapBounds | null>(null)

  useEffect(() => {
    // Center on GPS only if no saved view yet
    const saved = localStorage.getItem('guardianes-last-map-view')
    if (saved) return
    navigator.geolocation?.getCurrentPosition(
      (pos) => setUserPosition([pos.coords.latitude, pos.coords.longitude]),
      () => { /* fallback silently to default center */ },
      { timeout: 5000, maximumAge: 30000, enableHighAccuracy: false }
    )
  }, [])

  const handleAddExperience = () => {
    navigate('/new-experience')
  }

  return (
    <div className={styles.page}>
      {!isOnline && (
        <div className="offline-banner">
          {language === 'es'
            ? 'Sin conexión — mostrando registros guardados localmente'
            : 'Offline — showing locally saved records'}
        </div>
      )}

      <div className={styles.mapWrapper}>
        <Suspense fallback={null}>
          <MapContainer
            onAddExperience={handleAddExperience}
            initialCenter={userPosition ?? undefined}
            onZoomChange={setMapZoom}
            onBoundsChange={setMapBounds}
          />
        </Suspense>

        <Link to="/new-experience" className={styles.fab}>
          <svg
            className={styles.fabIcon}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4v16m8-8H4"
            />
          </svg>
        </Link>

        <button
          className={styles.synthesisButton}
          onClick={() => setShowSynthesis(true)}
          title={language === 'es' ? 'Síntesis del área' : 'Area synthesis'}
        >
          ✦
        </button>

        <Link to="/" className={styles.backButton}>
          <svg
            width="24"
            height="24"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10 19l-7-7m0 0l7-7m-7 7h18"
            />
          </svg>
        </Link>
      </div>

      {showSynthesis && (
        <Suspense fallback={null}>
          <SynthesisPanel
            onClose={() => setShowSynthesis(false)}
            currentZoom={mapZoom}
            bounds={mapBounds}
          />
        </Suspense>
      )}
    </div>
  )
}
