import { useState, useEffect, useCallback } from 'react'
import { getPendingSyncCount } from '../services/offline/db'
import { processSyncQueue, isSyncInProgress } from '../services/offline/syncManager'

export interface OnlineStatus {
  isOnline: boolean
  pendingSync: number
  isSyncing: boolean
  lastSyncAt: Date | null
  triggerSync: () => Promise<void>
}

export function useOnlineStatus(): OnlineStatus {
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [pendingSync, setPendingSync] = useState(0)
  const [isSyncing, setIsSyncing] = useState(false)
  const [lastSyncAt, setLastSyncAt] = useState<Date | null>(null)

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true)
      triggerSync()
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
  }, [])

  useEffect(() => {
    const updatePendingCount = async () => {
      const count = await getPendingSyncCount()
      setPendingSync(count)
    }

    updatePendingCount()
    const interval = setInterval(updatePendingCount, 5000)

    return () => clearInterval(interval)
  }, [])

  const triggerSync = useCallback(async () => {
    if (!navigator.onLine || isSyncInProgress()) {
      return
    }

    setIsSyncing(true)
    try {
      await processSyncQueue()
      setLastSyncAt(new Date())
      const count = await getPendingSyncCount()
      setPendingSync(count)
    } finally {
      setIsSyncing(false)
    }
  }, [])

  return {
    isOnline,
    pendingSync,
    isSyncing,
    lastSyncAt,
    triggerSync
  }
}
