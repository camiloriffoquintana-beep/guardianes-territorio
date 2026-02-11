import { useState, useCallback } from 'react'

export interface GeolocationState {
  latitude: number | null
  longitude: number | null
  accuracy: number | null
  error: string | null
  isLoading: boolean
}

export interface UseGeolocationReturn extends GeolocationState {
  getCurrentPosition: () => Promise<{ lat: number; lng: number } | null>
  clearError: () => void
}

const defaultState: GeolocationState = {
  latitude: null,
  longitude: null,
  accuracy: null,
  error: null,
  isLoading: false
}

export function useGeolocation(): UseGeolocationReturn {
  const [state, setState] = useState<GeolocationState>(defaultState)

  const getCurrentPosition = useCallback(async (): Promise<{ lat: number; lng: number } | null> => {
    if (!navigator.geolocation) {
      setState(prev => ({
        ...prev,
        error: 'La geolocalización no está disponible en este dispositivo',
        isLoading: false
      }))
      return null
    }

    setState(prev => ({ ...prev, isLoading: true, error: null }))

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude, accuracy } = position.coords
          setState({
            latitude,
            longitude,
            accuracy,
            error: null,
            isLoading: false
          })
          resolve({ lat: latitude, lng: longitude })
        },
        (error) => {
          let errorMessage: string

          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = 'Permiso de ubicación denegado. Por favor, habilita el acceso a tu ubicación.'
              break
            case error.POSITION_UNAVAILABLE:
              errorMessage = 'No se pudo obtener tu ubicación. Intenta de nuevo.'
              break
            case error.TIMEOUT:
              errorMessage = 'Tiempo de espera agotado. Verifica tu conexión GPS.'
              break
            default:
              errorMessage = 'Error desconocido al obtener la ubicación.'
          }

          setState(prev => ({
            ...prev,
            error: errorMessage,
            isLoading: false
          }))
          resolve(null)
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 60000
        }
      )
    })
  }, [])

  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }))
  }, [])

  return {
    ...state,
    getCurrentPosition,
    clearError
  }
}
