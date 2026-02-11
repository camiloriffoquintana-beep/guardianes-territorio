-- Migration: Create syntheses table
-- Description: Stores AI-generated syntheses of experiences in an area

CREATE TABLE public.syntheses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,

  -- For anonymous users (email-only access)
  email TEXT,

  -- Area selected
  area_bounds JSONB NOT NULL,
  area_center_lat DECIMAL(10, 8),
  area_center_lng DECIMAL(11, 8),

  -- Experiences included
  experience_ids UUID[] NOT NULL,
  experience_count INTEGER NOT NULL,

  -- Summary stats (cached for quick display)
  categories_summary JSONB NOT NULL,
  emotions_summary JSONB NOT NULL,

  -- AI response
  prompt_used TEXT NOT NULL,
  result_text TEXT NOT NULL,
  model_version TEXT NOT NULL,
  tokens_used INTEGER,

  -- Metadata
  locale TEXT DEFAULT 'es' CHECK (locale IN ('es', 'en')),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,

  -- Constraint: must have user_id or email
  CONSTRAINT has_user_or_email CHECK (
    user_id IS NOT NULL OR email IS NOT NULL
  )
);

-- Enable RLS
ALTER TABLE public.syntheses ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view own syntheses"
  ON syntheses FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own syntheses"
  ON syntheses FOR INSERT
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- Indexes
CREATE INDEX idx_syntheses_user_id ON syntheses(user_id);
CREATE INDEX idx_syntheses_email ON syntheses(email) WHERE email IS NOT NULL;
CREATE INDEX idx_syntheses_created_at ON syntheses(created_at DESC);
