import { useState, useCallback, useEffect } from 'react'
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet'
import L from 'leaflet'
import { useLanguage } from '../../../hooks/useLanguage'
import styles from './LocationPicker.module.css'

// Fix for default marker icon in Leaflet with Vite
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
})

interface LocationPickerProps {
  latitude: number | null
  longitude: number | null
  onLocationChange: (lat: number, lng: number) => void
  onLocationNameChange?: (name: string) => void
  locationName?: string
}

interface SearchResult {
  display_name: string
  lat: string
  lon: string
}

// Component to handle map clicks
function MapClickHandler({ onLocationChange }: { onLocationChange: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onLocationChange(e.latlng.lat, e.latlng.lng)
    },
  })
  return null
}

// Component to recenter map when location changes
function MapRecenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap()
  useEffect(() => {
    map.setView([lat, lng], map.getZoom())
  }, [lat, lng, map])
  return null
}

// Draggable marker component
function DraggableMarker({
  position,
  onPositionChange
}: {
  position: [number, number]
  onPositionChange: (lat: number, lng: number) => void
}) {
  const [markerRef, setMarkerRef] = useState<L.Marker | null>(null)

  const eventHandlers = {
    dragend() {
      if (markerRef) {
        const latlng = markerRef.getLatLng()
        onPositionChange(latlng.lat, latlng.lng)
      }
    },
  }

  return (
    <Marker
      draggable={true}
      eventHandlers={eventHandlers}
      position={position}
      ref={setMarkerRef}
    />
  )
}

export default function LocationPicker({
  latitude,
  longitude,
  onLocationChange,
  onLocationNameChange,
  locationName = ''
}: LocationPickerProps) {
  const { language } = useLanguage()
  const es = language === 'es'
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const [localName, setLocalName] = useState(locationName)

  // Default center (Concepción, Chile)
  const defaultLat = latitude ?? -36.8270
  const defaultLng = longitude ?? -73.0503

  const handleSearch = useCallback(async () => {
    if (!searchQuery.trim()) return

    setIsSearching(true)
    setShowResults(true)

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=5`,
        {
          headers: {
            'Accept-Language': language,
          },
        }
      )
      const data = await response.json()
      setSearchResults(data)
    } catch (error) {
      console.error('Error searching location:', error)
      setSearchResults([])
    } finally {
      setIsSearching(false)
    }
  }, [language, searchQuery])

  const handleSelectResult = (result: SearchResult) => {
    const lat = parseFloat(result.lat)
    const lng = parseFloat(result.lon)
    onLocationChange(lat, lng)
    setSearchQuery('')
    setShowResults(false)
    setSearchResults([])

    // Auto-fill location name from search result
    const shortName = result.display_name.split(',')[0]
    setLocalName(shortName)
    onLocationNameChange?.(shortName)
  }

  const handleNameChange = (name: string) => {
    setLocalName(name)
    onLocationNameChange?.(name)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleSearch()
    }
  }

  return (
    <div className={styles.container}>
      <div className={styles.searchContainer}>
        <div className={styles.searchInputWrapper}>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={es ? 'Buscar dirección o lugar...' : 'Search address or place...'}
            className={styles.searchInput}
          />
          <button
            type="button"
            onClick={handleSearch}
            disabled={isSearching || !searchQuery.trim()}
            className={styles.searchButton}
          >
            {isSearching ? '...' : '🔍'}
          </button>
        </div>

        {showResults && searchResults.length > 0 && (
          <ul className={styles.searchResults}>
            {searchResults.map((result, index) => (
              <li key={index}>
                <button
                  type="button"
                  onClick={() => handleSelectResult(result)}
                  className={styles.resultItem}
                >
                  📍 {result.display_name}
                </button>
              </li>
            ))}
          </ul>
        )}

        {showResults && searchResults.length === 0 && !isSearching && searchQuery && (
          <div className={styles.noResults}>
            {es ? 'No se encontraron resultados' : 'No results found'}
          </div>
        )}
      </div>

      <div className={styles.mapWrapper}>
        <MapContainer
          center={[defaultLat, defaultLng]}
          zoom={15}
          className={styles.map}
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapClickHandler onLocationChange={onLocationChange} />
          {latitude !== null && longitude !== null && (
            <>
              <MapRecenter lat={latitude} lng={longitude} />
              <DraggableMarker
                position={[latitude, longitude]}
                onPositionChange={onLocationChange}
              />
            </>
          )}
        </MapContainer>
        <p className={styles.mapHint}>
          {es ? 'Toca el mapa o arrastra el marcador para ajustar la ubicación' : 'Tap the map or drag the marker to adjust the location'}
        </p>
      </div>

      {latitude !== null && longitude !== null && (
        <div className={styles.coordinates}>
          <span className={styles.coordLabel}>{es ? 'Coordenadas:' : 'Coordinates:'}</span>
          <span className={styles.coordValue}>
            {latitude.toFixed(5)}, {longitude.toFixed(5)}
          </span>
        </div>
      )}

      <div className={styles.nameInput}>
        <label className={styles.nameLabel}>
          {es ? 'Nombre del lugar (opcional)' : 'Place name (optional)'}
        </label>
        <input
          type="text"
          value={localName}
          onChange={(e) => handleNameChange(e.target.value)}
          placeholder={es ? 'Ej: Humedal Rocuant, Playa Los Molles...' : 'E.g.: Rocuant Wetland, Los Molles Beach...'}
          className={styles.nameField}
        />
      </div>
    </div>
  )
}
