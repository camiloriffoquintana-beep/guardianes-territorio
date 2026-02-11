-- Migration: Create anonymous_requests table
-- Description: Track requests from users who only provide email (not full registration)

CREATE TYPE request_type AS ENUM (
  'synthesis',
  'download'
);

CREATE TABLE public.anonymous_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  request_type request_type NOT NULL,

  -- Context
  area_bounds JSONB,
  experience_count INTEGER,

  -- Metadata
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Enable RLS (only service role can access)
ALTER TABLE public.anonymous_requests ENABLE ROW LEVEL SECURITY;

-- No policies - only service role (Edge Functions) can access this table

-- Index for email lookups and rate limiting
CREATE INDEX idx_anonymous_requests_email ON anonymous_requests(email);
CREATE INDEX idx_anonymous_requests_created_at ON anonymous_requests(created_at DESC);
CREATE INDEX idx_anonymous_requests_email_time ON anonymous_requests(email, created_at DESC);
