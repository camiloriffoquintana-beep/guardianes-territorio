export type ClimateZone = 'tropical' | 'arid' | 'temperate' | 'tundra'

type Bounds = {
  minLat: number
  maxLat: number
  minLng: number
  maxLng: number
  zone: ClimateZone
}

// Heuristica simple para zonas aridas conocidas.
const ARID_BOXES: Bounds[] = [
  // Atacama
  { minLat: -27.5, maxLat: -17, minLng: -76, maxLng: -68, zone: 'arid' },
  // Sahara
  { minLat: 15, maxLat: 33, minLng: -17, maxLng: 35, zone: 'arid' },
  // Arabian Peninsula
  { minLat: 15, maxLat: 30, minLng: 35, maxLng: 60, zone: 'arid' },
  // Gobi
  { minLat: 37, maxLat: 47, minLng: 90, maxLng: 110, zone: 'arid' },
  // Australian Outback
  { minLat: -30, maxLat: -15, minLng: 120, maxLng: 145, zone: 'arid' },
  // US Southwest / Northern Mexico
  { minLat: 25, maxLat: 37, minLng: -117, maxLng: -103, zone: 'arid' }
]

function inBounds(lat: number, lng: number, bounds: Bounds) {
  return lat >= bounds.minLat && lat <= bounds.maxLat && lng >= bounds.minLng && lng <= bounds.maxLng
}

export function climateFromLatLng(lat: number, lng: number): ClimateZone {
  const absLat = Math.abs(lat)

  for (const box of ARID_BOXES) {
    if (inBounds(lat, lng, box)) return box.zone
  }

  if (absLat <= 23.5) return 'tropical'
  if (absLat >= 60) return 'tundra'
  return 'temperate'
}

function hexToRgb(hex: string) {
  const raw = hex.replace('#', '').trim()
  const value = raw.length === 3
    ? raw.split('').map((ch) => ch + ch).join('')
    : raw
  if (value.length !== 6) return null
  const num = parseInt(value, 16)
  if (Number.isNaN(num)) return null
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  }
}

export function readableTextColor(hex: string) {
  const rgb = hexToRgb(hex)
  if (!rgb) return '#ffffff'
  const luminance = (0.2126 * rgb.r + 0.7152 * rgb.g + 0.0722 * rgb.b) / 255
  return luminance > 0.7 ? '#2c2c2c' : '#ffffff'
}

export const CLIMATE_COLORS: Record<ClimateZone, string> = {
  tropical: '#4F7A56',
  arid: '#C9A76B',
  temperate: '#5C7EA8',
  tundra: '#F2F4F6'
}
