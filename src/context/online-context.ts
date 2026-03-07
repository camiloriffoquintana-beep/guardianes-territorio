import { createContext } from 'react'
import type { OnlineStatus } from '../hooks/useOnlineStatus'

export const OnlineContext = createContext<OnlineStatus | undefined>(undefined)
