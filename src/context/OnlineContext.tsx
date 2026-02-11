import { createContext, useContext, type ReactNode } from 'react'
import { useOnlineStatus, type OnlineStatus } from '../hooks/useOnlineStatus'

const OnlineContext = createContext<OnlineStatus | undefined>(undefined)

export function OnlineProvider({ children }: { children: ReactNode }) {
  const onlineStatus = useOnlineStatus()

  return (
    <OnlineContext.Provider value={onlineStatus}>
      {children}
    </OnlineContext.Provider>
  )
}

export function useOnline(): OnlineStatus {
  const context = useContext(OnlineContext)
  if (context === undefined) {
    throw new Error('useOnline must be used within an OnlineProvider')
  }
  return context
}
