import { useState, useEffect, useCallback } from 'react'
import { getErroredSyncCount, getPendingSyncCount } from '../services/offline/db'
import {
  processSyncQueue,
  isSyncInProgress,
  retryErroredSyncItems
} from '../services/offline/syncManager'
import { notifySyncResumed } from '../store/notificationActions'

export interface OnlineStatus {
  isOnline: boolean
  pendingSync: number
  syncErrorCount: number
  isSyncing: boolean
  lastSyncAt: Date | null
  triggerSync: () => Promise<void>
  retryFailedSync: () => Promise<void>
}

export function useOnlineStatus(): OnlineStatus {
  const [isOnline, setIsOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine)
  const [pendingSync, setPendingSync] = useState(0)
  const [syncErrorCount, setSyncErrorCount] = useState(0)
  const [isSyncing, setIsSyncing] = useState(false)
  const [lastSyncAt, setLastSyncAt] = useState<Date | null>(null)

  const refreshSyncState = useCallback(async () => {
    const [pendingCount, errorCount] = await Promise.all([
      getPendingSyncCount(),
      getErroredSyncCount()
    ])

    setPendingSync(pendingCount)
    setSyncErrorCount(errorCount)
  }, [])

  const triggerSync = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.onLine || isSyncInProgress()) {
      return
    }

    setIsSyncing(true)
    try {
      const result = await processSyncQueue()
      if (result.success > 0) {
        setLastSyncAt(new Date())
      }
    } finally {
      await refreshSyncState()
      setIsSyncing(false)
    }
  }, [refreshSyncState])

  const retryFailedSync = useCallback(async () => {
    const retryCount = await retryErroredSyncItems()
    if (retryCount === 0) {
      await refreshSyncState()
      return
    }

    await refreshSyncState()

    if (typeof navigator !== 'undefined' && navigator.onLine) {
      await triggerSync()
    }
  }, [refreshSyncState, triggerSync])

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true)
      void (async () => {
        const pendingCount = await getPendingSyncCount()
        if (pendingCount > 0) {
          notifySyncResumed()
        }
        await triggerSync()
      })()
    }

    const handleOffline = () => {
      setIsOnline(false)
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [triggerSync])

  useEffect(() => {
    void refreshSyncState()
    const interval = window.setInterval(() => {
      void refreshSyncState()
    }, 5000)

    return () => window.clearInterval(interval)
  }, [refreshSyncState])

  return {
    isOnline,
    pendingSync,
    syncErrorCount,
    isSyncing,
    lastSyncAt,
    triggerSync,
    retryFailedSync
  }
}
