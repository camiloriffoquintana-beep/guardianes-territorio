import L from 'leaflet'

export function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const toRad = (value: number) => (value * Math.PI) / 180
  const radius = 6371
  const dLat = toRad(bLat - aLat)
  const dLng = toRad(bLng - aLng)
  const lat1 = toRad(aLat)
  const lat2 = toRad(bLat)

  const sinDLat = Math.sin(dLat / 2)
  const sinDLng = Math.sin(dLng / 2)

  const a = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return radius * c
}

export function centroid(points: Array<{ latitude: number; longitude: number }>): [number, number] {
  if (points.length === 0) return [0, 0]
  const sum = points.reduce(
    (acc, point) => {
      acc.lat += point.latitude
      acc.lng += point.longitude
      return acc
    },
    { lat: 0, lng: 0 }
  )

  return [sum.lat / points.length, sum.lng / points.length]
}

export function boundsFromPoints(points: Array<{ latitude: number; longitude: number }>): L.LatLngBounds {
  return L.latLngBounds(points.map((point) => [point.latitude, point.longitude] as [number, number]))
}
