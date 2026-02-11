-- Migration: Create synthesis_rate_limits table
-- Description: Track synthesis requests for rate limiting

CREATE TABLE public.synthesis_rate_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  email TEXT,
  request_count INTEGER DEFAULT 1,
  window_start TIMESTAMPTZ DEFAULT NOW() NOT NULL,

  CONSTRAINT has_user_or_email CHECK (
    user_id IS NOT NULL OR email IS NOT NULL
  ),
  CONSTRAINT unique_user UNIQUE (user_id),
  CONSTRAINT unique_email UNIQUE (email)
);

-- Enable RLS (only service role can access)
ALTER TABLE public.synthesis_rate_limits ENABLE ROW LEVEL SECURITY;

-- Function to check and update rate limit
CREATE OR REPLACE FUNCTION check_synthesis_rate_limit(
  p_user_id UUID DEFAULT NULL,
  p_email TEXT DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
  v_record synthesis_rate_limits%ROWTYPE;
  v_limit INTEGER;
  v_window_hours INTEGER := 1;
BEGIN
  -- Set limit based on user type
  IF p_user_id IS NOT NULL THEN
    v_limit := 10; -- Registered users: 10/hour
  ELSE
    v_limit := 3;  -- Anonymous with email: 3/hour
  END IF;

  -- Find existing record
  IF p_user_id IS NOT NULL THEN
    SELECT * INTO v_record FROM synthesis_rate_limits WHERE user_id = p_user_id;
  ELSE
    SELECT * INTO v_record FROM synthesis_rate_limits WHERE email = p_email;
  END IF;

  -- If no record exists, create one and allow
  IF v_record IS NULL THEN
    INSERT INTO synthesis_rate_limits (user_id, email, request_count, window_start)
    VALUES (p_user_id, p_email, 1, NOW());
    RETURN TRUE;
  END IF;

  -- If window has expired, reset counter
  IF v_record.window_start < NOW() - (v_window_hours || ' hours')::INTERVAL THEN
    UPDATE synthesis_rate_limits
    SET request_count = 1, window_start = NOW()
    WHERE id = v_record.id;
    RETURN TRUE;
  END IF;

  -- Check if under limit
  IF v_record.request_count < v_limit THEN
    UPDATE synthesis_rate_limits
    SET request_count = request_count + 1
    WHERE id = v_record.id;
    RETURN TRUE;
  END IF;

  -- Rate limit exceeded
  RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get remaining requests
CREATE OR REPLACE FUNCTION get_remaining_synthesis_requests(
  p_user_id UUID DEFAULT NULL,
  p_email TEXT DEFAULT NULL
)
RETURNS INTEGER AS $$
DECLARE
  v_record synthesis_rate_limits%ROWTYPE;
  v_limit INTEGER;
  v_window_hours INTEGER := 1;
BEGIN
  IF p_user_id IS NOT NULL THEN
    v_limit := 10;
    SELECT * INTO v_record FROM synthesis_rate_limits WHERE user_id = p_user_id;
  ELSE
    v_limit := 3;
    SELECT * INTO v_record FROM synthesis_rate_limits WHERE email = p_email;
  END IF;

  IF v_record IS NULL THEN
    RETURN v_limit;
  END IF;

  IF v_record.window_start < NOW() - (v_window_hours || ' hours')::INTERVAL THEN
    RETURN v_limit;
  END IF;

  RETURN GREATEST(0, v_limit - v_record.request_count);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
