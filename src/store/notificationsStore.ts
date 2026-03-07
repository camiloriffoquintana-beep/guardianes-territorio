import { create } from 'zustand'
import { nanoid } from 'nanoid'

export type SyncEventType =
  | 'saved_local'
  | 'sync_success'
  | 'sync_error'
  | 'sync_resumed'
  | 'validation_updated'

export interface AppNotification {
  id: string
  type: SyncEventType
  message: string
  timestamp: number
  read: boolean
  /** For 'sync_error': localId of the failed experience */
  localId?: string
}

interface NotificationsState {
  queue: AppNotification[]
  addNotification: (type: SyncEventType, message: string, localId?: string) => void
  markRead: (id: string) => void
  clearAll: () => void
  unreadCount: () => number
}

export const useNotificationsStore = create<NotificationsState>((set, get) => ({
  queue: [],

  addNotification: (type, message, localId) => {
    const notification: AppNotification = {
      id: nanoid(),
      type,
      message,
      timestamp: Date.now(),
      read: false,
      localId
    }
    set((state) => ({
      queue: [...state.queue.slice(-19), notification] // keep last 20
    }))
  },

  markRead: (id) => {
    set((state) => ({
      queue: state.queue.map((n) => (n.id === id ? { ...n, read: true } : n))
    }))
  },

  clearAll: () => set({ queue: [] }),

  unreadCount: () => get().queue.filter((n) => !n.read).length
}))
