import { useState } from 'react'
import { useOnline } from '../../hooks/useOnline'
import { useLanguage } from '../../hooks/useLanguage'
import styles from './SyncStatusBar.module.css'

export default function SyncStatusBar() {
  const { isOnline, pendingSync, syncErrorCount, isSyncing, triggerSync, retryFailedSync } = useOnline()
  const { language } = useLanguage()
  const es = language === 'es'
  const [expanded, setExpanded] = useState(false)

  const getStatus = () => {
    if (isSyncing) return 'syncing' as const
    if (syncErrorCount > 0) return 'error' as const
    if (!isOnline) return 'offline' as const
    if (pendingSync > 0) return 'pending' as const
    return 'synced' as const
  }

  const status = getStatus()

  const statusConfig = {
    synced: {
      icon: '✓',
      text: es ? 'Todo guardado' : 'All saved',
      className: styles.synced
    },
    pending: {
      icon: '⏳',
      text: es
        ? (pendingSync === 1
          ? '1 registro esperando conexión'
          : `${pendingSync} registros esperando conexión`)
        : (pendingSync === 1
          ? '1 record waiting for connection'
          : `${pendingSync} records waiting for connection`),
      className: styles.pending
    },
    syncing: {
      icon: '↻',
      text: es ? 'Guardando en la nube...' : 'Saving to cloud...',
      className: styles.syncing
    },
    offline: {
      icon: '◌',
      text: pendingSync > 0
        ? (es
          ? `Sin señal — ${pendingSync} registro${pendingSync > 1 ? 's' : ''} guardado${pendingSync > 1 ? 's' : ''} en tu teléfono`
          : `Offline — ${pendingSync} record${pendingSync > 1 ? 's' : ''} saved on your device`)
        : (es ? 'Sin señal — tus registros están seguros' : 'Offline — your records are safe'),
      className: styles.offline
    },
    error: {
      icon: '!',
      text: es
        ? `${syncErrorCount} registro${syncErrorCount === 1 ? '' : 's'} necesita${syncErrorCount === 1 ? '' : 'n'} reintento`
        : `${syncErrorCount} record${syncErrorCount === 1 ? '' : 's'} need${syncErrorCount === 1 ? 's' : ''} retry`,
      className: styles.error
    }
  }

  const config = statusConfig[status]

  const handleClick = async () => {
    if (status === 'error' && isOnline) {
      await retryFailedSync()
      return
    }

    if (status === 'pending' && isOnline) {
      await triggerSync()
      return
    }

    setExpanded((v) => !v)
  }

  const ariaLabel = es ? 'Estado de sincronización' : 'Sync status'

  return (
    <button
      type="button"
      className={`${styles.chip} ${config.className}`}
      onClick={() => { void handleClick() }}
      aria-label={ariaLabel}
    >
      <span className={`${styles.icon} ${status === 'syncing' ? styles.spin : ''}`}>
        {config.icon}
      </span>
      <span className={styles.text}>{config.text}</span>
      {status === 'error' && isOnline && (
        <span className={styles.action}>{es ? 'Reintentar' : 'Retry'}</span>
      )}
      {status === 'pending' && isOnline && (
        <span className={styles.action}>{es ? 'Sincronizar' : 'Sync'}</span>
      )}

      {expanded && status === 'offline' && (
        <div className={styles.tooltip}>
          {es
            ? 'Trabajas sin conexión. Todo lo que registres se guarda en este dispositivo y se sincronizará automáticamente cuando vuelva la señal.'
            : 'You are working offline. Everything you record is saved on this device and will sync automatically when you reconnect.'}
        </div>
      )}
      {expanded && status === 'error' && (
        <div className={styles.tooltip}>
          {isOnline
            ? (es
              ? 'Algunos registros agotaron sus reintentos. Toca para volver a ponerlos en cola.'
              : 'Some records exhausted their retries. Tap to queue them again.')
            : (es
              ? 'Hay registros con error. Cuando vuelva la señal, toca para reintentarlos.'
              : 'Some records failed to sync. When you are back online, tap to retry them.')}
        </div>
      )}
    </button>
  )
}
