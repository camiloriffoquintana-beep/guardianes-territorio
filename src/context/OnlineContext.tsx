import type { ReactNode } from 'react'
import { useOnlineStatus } from '../hooks/useOnlineStatus'
import { OnlineContext } from './online-context'

export function OnlineProvider({ children }: { children: ReactNode }) {
  const onlineStatus = useOnlineStatus()

  return (
    <OnlineContext.Provider value={onlineStatus}>
      {children}
    </OnlineContext.Provider>
  )
}
