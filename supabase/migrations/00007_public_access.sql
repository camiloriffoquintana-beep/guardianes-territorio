-- Migration: Public access model
-- Description: Make user_id nullable, add apodo/source_type/device_hash,
--              update FK to SET NULL, add RLS for anonymous inserts,
--              add rate limit function for anonymous record creation.

-- 1. Make user_id nullable and change FK to SET NULL
--    (preserves research data if a profile is deleted)
ALTER TABLE public.experiences
  ALTER COLUMN user_id DROP NOT NULL;

ALTER TABLE public.experiences
  DROP CONSTRAINT experiences_user_id_fkey;

ALTER TABLE public.experiences
  ADD CONSTRAINT experiences_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

-- 2. Add new columns
ALTER TABLE public.experiences
  ADD COLUMN apodo TEXT CHECK (
    apodo IS NULL OR (length(trim(apodo)) >= 2 AND length(apodo) <= 50)
  ),
  ADD COLUMN source_type TEXT DEFAULT 'registered'
    CHECK (source_type IN ('anonymous', 'registered')),
  ADD COLUMN device_hash TEXT;

-- 3. Backfill existing registered records
UPDATE public.experiences
  SET source_type = 'registered'
  WHERE user_id IS NOT NULL AND source_type IS NULL;

-- 4. Add RLS policy for anonymous inserts
--    (existing "Users can insert own experiences" policy covers auth.uid() = user_id)
CREATE POLICY "Anonymous with apodo can insert"
  ON public.experiences FOR INSERT
  WITH CHECK (
    user_id IS NULL
    AND apodo IS NOT NULL
    AND length(trim(apodo)) >= 2
  );

-- 5. Rate limit for anonymous record creation by device_hash
--    Max 20 records per device_hash per hour
CREATE OR REPLACE FUNCTION check_anonymous_record_rate_limit(
  p_device_hash TEXT
)
RETURNS BOOLEAN AS $$
DECLARE
  v_count INTEGER;
BEGIN
  IF p_device_hash IS NULL THEN
    RETURN TRUE; -- no device hash, allow (will be filtered by apodo policy)
  END IF;

  SELECT COUNT(*) INTO v_count
  FROM public.experiences
  WHERE device_hash = p_device_hash
    AND created_at > NOW() - INTERVAL '1 hour'
    AND source_type = 'anonymous';

  RETURN v_count < 20;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- STORAGE POLICY NOTE:
-- Add manually via Supabase Dashboard > Storage > experience-photos > Policies:
--
-- Policy name : "Anonymous can upload to anonymous folder"
-- Operation   : INSERT
-- Target roles: public (anon)
-- USING expr  : (bucket_id = 'experience-photos')
-- WITH CHECK  : (bucket_id = 'experience-photos'
--               AND (storage.foldername(name))[1] = 'anonymous')
