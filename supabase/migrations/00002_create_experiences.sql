-- Migration: Create experiences table
-- Description: Main table for storing user experiences with nature

-- Enum for categories
CREATE TYPE experience_category AS ENUM (
  'encuentro_ser_vivo',
  'cambio',
  'practica_cuidado',
  'amenaza',
  'conexion',
  'recuerdo'
);

-- Enum for emotions
CREATE TYPE experience_emotion AS ENUM (
  'conectado',
  'agradecido',
  'preocupado',
  'triste',
  'esperanzado'
);

-- Enum for temporality type
CREATE TYPE temporality_type AS ENUM (
  'hoy',
  'hace_meses',
  'recuerdo_antiguo'
);

-- Main experiences table
CREATE TABLE public.experiences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,

  -- Content
  description TEXT NOT NULL,
  category experience_category NOT NULL,
  emotion experience_emotion NOT NULL,

  -- Temporality
  temporality_type temporality_type NOT NULL,
  temporality_date DATE,
  temporality_epoch TEXT,

  -- Comparison (for "antes era así...")
  comparison_text TEXT,

  -- Geolocation
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  location_name TEXT,

  -- Photo
  photo_url TEXT,
  photo_storage_path TEXT,

  -- Offline sync
  local_id TEXT UNIQUE,
  is_synced BOOLEAN DEFAULT TRUE,

  -- Privacy
  is_public BOOLEAN DEFAULT TRUE,

  -- Soft delete
  deleted_at TIMESTAMPTZ,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,

  -- Constraint: valid temporality combinations
  CONSTRAINT valid_temporality CHECK (
    (temporality_type = 'hoy' AND temporality_date IS NULL AND temporality_epoch IS NULL) OR
    (temporality_type = 'hace_meses' AND temporality_date IS NOT NULL AND temporality_epoch IS NULL) OR
    (temporality_type = 'recuerdo_antiguo' AND temporality_epoch IS NOT NULL)
  )
);

-- Enable RLS
ALTER TABLE public.experiences ENABLE ROW LEVEL SECURITY;

-- Policies
-- Anyone can view public experiences (for community map)
CREATE POLICY "Anyone can view public experiences"
  ON experiences FOR SELECT
  USING (is_public = TRUE AND deleted_at IS NULL);

-- Users can view their own experiences (including private)
CREATE POLICY "Users can view own experiences"
  ON experiences FOR SELECT
  USING (auth.uid() = user_id AND deleted_at IS NULL);

-- Users can insert their own experiences
CREATE POLICY "Users can insert own experiences"
  ON experiences FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own experiences
CREATE POLICY "Users can update own experiences"
  ON experiences FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Users can soft-delete their own experiences
CREATE POLICY "Users can delete own experiences"
  ON experiences FOR DELETE
  USING (auth.uid() = user_id);

-- Indexes for performance
CREATE INDEX idx_experiences_user_id ON experiences(user_id);
CREATE INDEX idx_experiences_category ON experiences(category);
CREATE INDEX idx_experiences_emotion ON experiences(emotion);
CREATE INDEX idx_experiences_temporality ON experiences(temporality_type);
CREATE INDEX idx_experiences_created_at ON experiences(created_at DESC);
CREATE INDEX idx_experiences_local_id ON experiences(local_id) WHERE local_id IS NOT NULL;
CREATE INDEX idx_experiences_not_deleted ON experiences(id) WHERE deleted_at IS NULL;
CREATE INDEX idx_experiences_public ON experiences(id) WHERE is_public = TRUE AND deleted_at IS NULL;

-- Spatial index for geographic queries
CREATE INDEX idx_experiences_location ON experiences(latitude, longitude);

-- Trigger for updated_at
CREATE TRIGGER update_experiences_updated_at
  BEFORE UPDATE ON experiences
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to get experiences within geographic bounds
CREATE OR REPLACE FUNCTION get_experiences_in_bounds(
  min_lat DECIMAL,
  max_lat DECIMAL,
  min_lng DECIMAL,
  max_lng DECIMAL,
  p_user_id UUID DEFAULT NULL,
  p_include_private BOOLEAN DEFAULT FALSE
)
RETURNS SETOF experiences AS $$
BEGIN
  RETURN QUERY
  SELECT *
  FROM experiences
  WHERE deleted_at IS NULL
    AND latitude BETWEEN min_lat AND max_lat
    AND longitude BETWEEN min_lng AND max_lng
    AND (
      is_public = TRUE
      OR (p_include_private = TRUE AND user_id = p_user_id)
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
