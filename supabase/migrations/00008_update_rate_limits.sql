-- Migration: Update synthesis rate limits
-- Description: 3/hour for registered users, 0 for anonymous (anonymous blocked at edge fn level).
--              Creates new versions of both rate limit functions.

CREATE OR REPLACE FUNCTION check_synthesis_rate_limit(
  p_user_id UUID DEFAULT NULL,
  p_email TEXT DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
  v_record synthesis_rate_limits%ROWTYPE;
  v_limit   INTEGER;
  v_window_hours INTEGER := 1;
BEGIN
  -- Anonymous users cannot request synthesis
  IF p_user_id IS NULL THEN
    RETURN FALSE;
  END IF;

  v_limit := 3; -- 3 per hour for registered users

  SELECT * INTO v_record
  FROM synthesis_rate_limits
  WHERE user_id = p_user_id;

  -- First request: create record and allow
  IF v_record IS NULL THEN
    INSERT INTO synthesis_rate_limits (user_id, email, request_count, window_start)
    VALUES (p_user_id, p_email, 1, NOW());
    RETURN TRUE;
  END IF;

  -- Window expired: reset counter and allow
  IF v_record.window_start < NOW() - (v_window_hours || ' hours')::INTERVAL THEN
    UPDATE synthesis_rate_limits
    SET request_count = 1, window_start = NOW()
    WHERE id = v_record.id;
    RETURN TRUE;
  END IF;

  -- Within window and under limit: increment and allow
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

CREATE OR REPLACE FUNCTION get_remaining_synthesis_requests(
  p_user_id UUID DEFAULT NULL,
  p_email TEXT DEFAULT NULL
)
RETURNS INTEGER AS $$
DECLARE
  v_record synthesis_rate_limits%ROWTYPE;
  v_limit  INTEGER := 3;
  v_window_hours INTEGER := 1;
BEGIN
  IF p_user_id IS NULL THEN
    RETURN 0;
  END IF;

  SELECT * INTO v_record
  FROM synthesis_rate_limits
  WHERE user_id = p_user_id;

  IF v_record IS NULL THEN
    RETURN v_limit;
  END IF;

  IF v_record.window_start < NOW() - (v_window_hours || ' hours')::INTERVAL THEN
    RETURN v_limit;
  END IF;

  RETURN GREATEST(0, v_limit - v_record.request_count);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
