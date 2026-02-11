import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import 'leaflet/dist/leaflet.css'
import './assets/styles/globals.css'
import './assets/styles/animations.css'

// En desarrollo, desregistramos SW para evitar UI cacheada.
if ('serviceWorker' in navigator && import.meta.env.DEV) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    registrations.forEach((registration) => {
      registration.unregister()
    })
  })
}

// PWA registration - se habilita después del build
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  import('virtual:pwa-register').then(({ registerSW }) => {
    const updateSW = registerSW({
      onNeedRefresh() {
        const shouldUpdate = window.confirm(
          'Nueva versión disponible. ¿Actualizar ahora?'
        )
        if (shouldUpdate) {
          updateSW(true)
        }
      },
      onOfflineReady() {
        console.log('Guardianes del Territorio está listo para uso sin conexión')
      }
    })
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
