import { db } from './db'
import type { ActiveSession } from '../../types/session'

const ACTIVE_SESSION_KEY = 'active-session'
const ACTIVE_WALK_KEY = 'active-walk'

async function getJsonSetting<T>(key: string): Promise<T | null> {
  const record = await db.settings.get(key)
  if (!record?.value) return null

  try {
    return JSON.parse(record.value) as T
  } catch {
    return null
  }
}

async function setJsonSetting(key: string, value: unknown): Promise<void> {
  await db.settings.put({ key, value: JSON.stringify(value) })
}

export async function getActiveSession(): Promise<ActiveSession | null> {
  return getJsonSetting<ActiveSession>(ACTIVE_SESSION_KEY)
}

export async function setActiveSession(session: ActiveSession): Promise<void> {
  await setJsonSetting(ACTIVE_SESSION_KEY, session)
}

export async function clearActiveSession(): Promise<void> {
  await db.settings.delete(ACTIVE_SESSION_KEY)
}

export async function getActiveWalk(): Promise<string | null> {
  const record = await db.settings.get(ACTIVE_WALK_KEY)
  return record?.value ?? null
}

export async function setActiveWalk(walkId: string): Promise<void> {
  await db.settings.put({ key: ACTIVE_WALK_KEY, value: walkId })
}

export async function clearActiveWalk(): Promise<void> {
  await db.settings.delete(ACTIVE_WALK_KEY)
}
