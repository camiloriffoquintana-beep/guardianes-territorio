-- Migration: H2 facilitator sessions
-- Description: Adds collaborative facilitator sessions and links experiences to sessions.

BEGIN;

CREATE TABLE IF NOT EXISTS public.sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(6) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  facilitator_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  organization_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours'),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  participant_count INTEGER NOT NULL DEFAULT 0 CHECK (participant_count >= 0)
);

ALTER TABLE public.experiences
  ADD COLUMN IF NOT EXISTS session_id UUID REFERENCES public.sessions(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_sessions_facilitator_id ON public.sessions(facilitator_id);
CREATE INDEX IF NOT EXISTS idx_sessions_code_active ON public.sessions(code) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_experiences_session_id ON public.experiences(session_id) WHERE deleted_at IS NULL;

ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Facilitators can create sessions" ON public.sessions;
CREATE POLICY "Facilitators can create sessions"
  ON public.sessions FOR INSERT
  WITH CHECK (auth.uid() = facilitator_id);

DROP POLICY IF EXISTS "Facilitators can view own sessions" ON public.sessions;
CREATE POLICY "Facilitators can view own sessions"
  ON public.sessions FOR SELECT
  USING (auth.uid() = facilitator_id);

DROP POLICY IF EXISTS "Participants can join active sessions by code" ON public.sessions;
CREATE POLICY "Participants can join active sessions by code"
  ON public.sessions FOR SELECT
  USING (is_active = TRUE AND expires_at > NOW());

DROP POLICY IF EXISTS "Facilitators can update own sessions" ON public.sessions;
CREATE POLICY "Facilitators can update own sessions"
  ON public.sessions FOR UPDATE
  USING (auth.uid() = facilitator_id)
  WITH CHECK (auth.uid() = facilitator_id);

COMMIT;
