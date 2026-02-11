export const MAP_CONFIG = {
  defaultCenter: {
    lat: -36.8270,
    lng: -73.0503
  },
  defaultZoom: 13,
  minZoom: 4,
  maxZoom: 18,

  tileLayer: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  },

  regions: {
    concepcion: {
      name: 'Concepción',
      center: { lat: -36.8270, lng: -73.0503 },
      zoom: 13
    },
    iquique: {
      name: 'Iquique',
      center: { lat: -20.2133, lng: -70.1503 },
      zoom: 13
    },
    vancouver: {
      name: 'Vancouver',
      center: { lat: 49.2827, lng: -123.1207 },
      zoom: 12
    }
  },

  cluster: {
    maxClusterRadius: 50,
    spiderfyOnMaxZoom: true,
    showCoverageOnHover: false,
    zoomToBoundsOnClick: true
  },

  marker: {
    baseSize: 32,
    pulseAnimationDuration: '2s',
    ghostOpacity: 0.4
  }
}

export const BOUNDS_PADDING = 0.01
