import { useNotificationsStore } from './notificationsStore'

type UiLanguage = 'es' | 'en'

function getUiLanguage(): UiLanguage {
  if (typeof window === 'undefined') return 'es'
  const stored = window.localStorage.getItem('guardianes-language')
  return stored === 'en' ? 'en' : 'es'
}

function addNotification(type: 'saved_local' | 'sync_success' | 'sync_error' | 'sync_resumed', message: string, localId?: string) {
  useNotificationsStore.getState().addNotification(type, message, localId)
}

export function notifySavedLocal(localId?: string) {
  const isSpanish = getUiLanguage() === 'es'
  addNotification(
    'saved_local',
    isSpanish
      ? 'Registro guardado en este telefono. Se sincronizara cuando vuelva la senal.'
      : 'Saved on this device. It will sync when you reconnect.',
    localId
  )
}

export function notifySyncSuccess(successCount: number) {
  const isSpanish = getUiLanguage() === 'es'
  addNotification(
    'sync_success',
    isSpanish
      ? (successCount === 1
        ? 'Registro guardado en la nube.'
        : `${successCount} registros guardados en la nube.`)
      : (successCount === 1
        ? 'Record saved to the cloud.'
        : `${successCount} records saved to the cloud.`)
  )
}

export function notifySyncError(localId?: string) {
  const isSpanish = getUiLanguage() === 'es'
  addNotification(
    'sync_error',
    isSpanish
      ? 'No pudimos guardar en la nube. Tu registro sigue en este telefono.'
      : 'We could not save to the cloud. Your record is still on this device.',
    localId
  )
}

export function notifySyncResumed() {
  const isSpanish = getUiLanguage() === 'es'
  addNotification(
    'sync_resumed',
    isSpanish
      ? 'Volvio la conexion. Intentaremos sincronizar tus registros.'
      : 'Connection is back. We will try to sync your records.'
  )
}
