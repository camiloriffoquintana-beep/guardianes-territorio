import { supabase } from './client'
import type { FacilitatorSession } from '../../types/session'

interface CreateSessionInput {
  facilitatorId: string
  name: string
  organizationId?: string
  expiresAt?: string
}

function mapSession(row: Record<string, unknown>): FacilitatorSession {
  return {
    id: row.id as string,
    code: row.code as string,
    name: row.name as string,
    facilitatorId: row.facilitator_id as string,
    organizationId: row.organization_id as string | null | undefined,
    createdAt: row.created_at as string,
    expiresAt: row.expires_at as string,
    isActive: row.is_active as boolean,
    participantCount: Number(row.participant_count ?? 0)
  }
}

function makeSessionCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export async function createSession(input: CreateSessionInput): Promise<{ data: FacilitatorSession | null; error: Error | null }> {
  let attempts = 0
  let lastError: Error | null = null

  while (attempts < 4) {
    attempts += 1
    const code = makeSessionCode()
    const expiresAt = input.expiresAt ?? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    const { data, error } = await supabase
      .from('sessions')
      .insert({
        code,
        name: input.name,
        facilitator_id: input.facilitatorId,
        organization_id: input.organizationId ?? null,
        expires_at: expiresAt,
        is_active: true,
        participant_count: 0
      })
      .select('*')
      .single()

    if (!error && data) {
      return { data: mapSession(data), error: null }
    }

    lastError = error ? new Error(error.message) : new Error('Could not create session')
    if (!error?.message?.toLowerCase().includes('duplicate')) break
  }

  return { data: null, error: lastError }
}

export async function listFacilitatorSessions(facilitatorId: string): Promise<{ data: FacilitatorSession[]; error: Error | null }> {
  const { data, error } = await supabase
    .from('sessions')
    .select('*')
    .eq('facilitator_id', facilitatorId)
    .order('created_at', { ascending: false })

  if (error) {
    return { data: [], error: new Error(error.message) }
  }

  return { data: (data ?? []).map(mapSession), error: null }
}

export async function getSessionByCode(code: string): Promise<{ data: FacilitatorSession | null; error: Error | null }> {
  const { data, error } = await supabase
    .from('sessions')
    .select('*')
    .eq('code', code)
    .eq('is_active', true)
    .gt('expires_at', new Date().toISOString())
    .single()

  if (error) {
    return { data: null, error: new Error(error.message) }
  }

  return { data: mapSession(data), error: null }
}

export async function updateSessionActivity(sessionId: string, isActive: boolean): Promise<{ error: Error | null }> {
  const { error } = await supabase
    .from('sessions')
    .update({ is_active: isActive })
    .eq('id', sessionId)

  if (error) {
    return { error: new Error(error.message) }
  }

  return { error: null }
}

export async function incrementSessionParticipants(sessionId: string, participantCount: number): Promise<{ error: Error | null }> {
  const { error } = await supabase
    .from('sessions')
    .update({ participant_count: participantCount + 1 })
    .eq('id', sessionId)

  if (error) {
    return { error: new Error(error.message) }
  }

  return { error: null }
}
