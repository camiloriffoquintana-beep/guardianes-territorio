-- Migration: Create storage bucket and policies for experience photos
-- Description: Creates bucket `experience-photos` and required RLS policies.

BEGIN;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'experience-photos',
  'experience-photos',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']::text[]
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public can view experience photos" ON storage.objects;
CREATE POLICY "Public can view experience photos"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'experience-photos');

DROP POLICY IF EXISTS "Authenticated can upload own photos" ON storage.objects;
CREATE POLICY "Authenticated can upload own photos"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'experience-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Authenticated can delete own photos" ON storage.objects;
CREATE POLICY "Authenticated can delete own photos"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'experience-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Anonymous can upload to anonymous folder" ON storage.objects;
CREATE POLICY "Anonymous can upload to anonymous folder"
  ON storage.objects FOR INSERT
  TO anon
  WITH CHECK (
    bucket_id = 'experience-photos'
    AND (storage.foldername(name))[1] = 'anonymous'
  );

COMMIT;
