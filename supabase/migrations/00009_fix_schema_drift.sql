-- Migration: Fix schema drift between SQL and frontend types
-- Fixes:
--   1. Category enum: removes 'conexion'/'recuerdo', adds 'momento_especial'
--   2. Temporality enum: aligns with frontend ('presente','pasado_reciente','pasado_lejano','comparacion')
--   3. Adds missing columns: capture_mode, walk_id, walk_step, record_type,
--      validation_status, validation_note, narrative_observation, narrative_importance
--   4. Updates INSERT RLS policy to enforce anonymous rate limit via device_hash
--
-- Rollback:
--   - This migration is intended to run inside a transaction.
--   - If any statement fails, the whole migration is rolled back automatically.
--   - If you applied parts of it manually outside the migration runner, restore the
--     pre-00009 backup before retrying.

BEGIN;

-- ─── 1. Fix category ──────────────────────────────────────────────────────────

-- Drop constraint that references enum values
ALTER TABLE public.experiences DROP CONSTRAINT IF EXISTS valid_temporality;
ALTER TABLE public.experiences DROP CONSTRAINT IF EXISTS check_category;
ALTER TABLE public.experiences DROP CONSTRAINT IF EXISTS check_temporality_type;
ALTER TABLE public.experiences DROP CONSTRAINT IF EXISTS check_temporality_consistency;

-- Convert category to TEXT, drop old enum
ALTER TABLE public.experiences
  ALTER COLUMN category TYPE TEXT USING category::TEXT;

DROP TYPE IF EXISTS experience_category;

-- Normalize legacy category values before enforcing the new CHECK.
UPDATE public.experiences
  SET category = CASE category
    WHEN 'conexion' THEN 'momento_especial'
    WHEN 'recuerdo' THEN 'momento_especial'
    ELSE category
  END;

ALTER TABLE public.experiences
  ADD CONSTRAINT check_category
  CHECK (category IN (
    'encuentro_ser_vivo',
    'cambio',
    'practica_cuidado',
    'amenaza',
    'momento_especial'
  ));

-- ─── 2. Fix temporality ───────────────────────────────────────────────────────

ALTER TABLE public.experiences
  ALTER COLUMN temporality_type TYPE TEXT USING temporality_type::TEXT;

DROP TYPE IF EXISTS temporality_type;

-- Normalize legacy temporality values before enforcing new constraints.
UPDATE public.experiences
  SET temporality_type = CASE temporality_type
    WHEN 'hoy' THEN 'presente'
    WHEN 'hace_meses' THEN 'pasado_reciente'
    WHEN 'recuerdo_antiguo' THEN 'pasado_lejano'
    ELSE temporality_type
  END;

-- Clear legacy combinations that would violate the frontend contract.
UPDATE public.experiences
  SET temporality_date = NULL
  WHERE temporality_type IN ('presente', 'pasado_lejano', 'comparacion');

UPDATE public.experiences
  SET temporality_epoch = NULL
  WHERE temporality_type IN ('presente', 'pasado_reciente');

UPDATE public.experiences
  SET comparison_text = NULL
  WHERE temporality_type <> 'comparacion';

ALTER TABLE public.experiences
  ADD CONSTRAINT check_temporality_type
  CHECK (temporality_type IN (
    'presente',
    'pasado_reciente',
    'pasado_lejano',
    'comparacion'
  ));

ALTER TABLE public.experiences
  ADD CONSTRAINT check_temporality_consistency
  CHECK (
    (temporality_type = 'presente' AND temporality_date IS NULL AND temporality_epoch IS NULL AND comparison_text IS NULL)
    OR
    (temporality_type = 'pasado_reciente' AND temporality_date IS NOT NULL AND temporality_epoch IS NULL AND comparison_text IS NULL)
    OR
    (temporality_type = 'pasado_lejano' AND temporality_date IS NULL AND temporality_epoch IS NOT NULL AND comparison_text IS NULL)
    OR
    (temporality_type = 'comparacion' AND temporality_date IS NULL AND temporality_epoch IS NOT NULL AND comparison_text IS NOT NULL)
  );

-- ─── 3. Add missing columns ───────────────────────────────────────────────────

ALTER TABLE public.experiences
  ADD COLUMN IF NOT EXISTS capture_mode TEXT
    CHECK (capture_mode IS NULL OR capture_mode IN ('point', 'walk')),
  ADD COLUMN IF NOT EXISTS walk_id UUID,
  ADD COLUMN IF NOT EXISTS walk_step INTEGER,
  ADD COLUMN IF NOT EXISTS record_type TEXT DEFAULT 'community'
    CHECK (record_type IN ('community', 'researcher')),
  ADD COLUMN IF NOT EXISTS validation_status TEXT DEFAULT 'new'
    CHECK (validation_status IN ('new', 'reviewed', 'validated')),
  ADD COLUMN IF NOT EXISTS validation_note TEXT,
  ADD COLUMN IF NOT EXISTS narrative_observation TEXT,
  ADD COLUMN IF NOT EXISTS narrative_importance TEXT;

-- Backfill existing rows
UPDATE public.experiences
  SET capture_mode = 'point'
  WHERE capture_mode IS NULL;

UPDATE public.experiences
  SET record_type = 'community'
  WHERE record_type IS NULL;

UPDATE public.experiences
  SET validation_status = 'new'
  WHERE validation_status IS NULL;

-- ─── 4. Update INSERT RLS policy to enforce anonymous rate limit ───────────────

DROP POLICY IF EXISTS "Anonymous with apodo can insert" ON public.experiences;

CREATE POLICY "Anonymous with apodo can insert"
  ON public.experiences FOR INSERT
  WITH CHECK (
    (
      user_id IS NULL
      AND apodo IS NOT NULL
      AND length(trim(apodo)) >= 2
      AND (
        device_hash IS NULL
        OR check_anonymous_record_rate_limit(device_hash)
      )
    )
    OR
    (auth.uid() = user_id)
  );

COMMIT;
