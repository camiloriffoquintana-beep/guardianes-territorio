import { useState, useCallback, useRef } from 'react'
import { compressImage } from '../utils/imageCompression'

export interface UseCameraReturn {
  photo: Blob | null
  photoPreview: string | null
  isCapturing: boolean
  error: string | null
  captureFromCamera: () => Promise<void>
  selectFromGallery: () => Promise<void>
  clearPhoto: () => void
  clearError: () => void
}

export function useCamera(): UseCameraReturn {
  const [photo, setPhoto] = useState<Blob | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [isCapturing, setIsCapturing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const inputRef = useRef<HTMLInputElement | null>(null)

  const processFile = useCallback(async (file: File) => {
    setIsCapturing(true)
    setError(null)

    try {
      const compressed = await compressImage(file)
      setPhoto(compressed)

      const previewUrl = URL.createObjectURL(compressed)
      setPhotoPreview(previewUrl)
    } catch (err) {
      setError('Error al procesar la imagen. Intenta de nuevo.')
      console.error('Image processing error:', err)
    } finally {
      setIsCapturing(false)
    }
  }, [])

  const createInput = useCallback((capture?: string) => {
    if (inputRef.current) {
      document.body.removeChild(inputRef.current)
    }

    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    if (capture) {
      input.capture = capture
    }
    input.style.display = 'none'

    input.onchange = async (e) => {
      const target = e.target as HTMLInputElement
      const file = target.files?.[0]
      if (file) {
        await processFile(file)
      }
      document.body.removeChild(input)
      inputRef.current = null
    }

    document.body.appendChild(input)
    inputRef.current = input
    return input
  }, [processFile])

  const captureFromCamera = useCallback(async () => {
    const input = createInput('environment')
    input.click()
  }, [createInput])

  const selectFromGallery = useCallback(async () => {
    const input = createInput()
    input.click()
  }, [createInput])

  const clearPhoto = useCallback(() => {
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview)
    }
    setPhoto(null)
    setPhotoPreview(null)
  }, [photoPreview])

  const clearError = useCallback(() => {
    setError(null)
  }, [])

  return {
    photo,
    photoPreview,
    isCapturing,
    error,
    captureFromCamera,
    selectFromGallery,
    clearPhoto,
    clearError
  }
}
