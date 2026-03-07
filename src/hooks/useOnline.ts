import { useContext } from 'react'
import { OnlineContext } from '../context/online-context'
import type { OnlineStatus } from './useOnlineStatus'

export function useOnline(): OnlineStatus {
  const context = useContext(OnlineContext)
  if (context === undefined) {
    throw new Error('useOnline must be used within an OnlineProvider')
  }
  return context
}
