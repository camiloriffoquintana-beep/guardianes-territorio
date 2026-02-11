-- Migration: Create storage bucket for experience photos
-- Note: This should be run via Supabase Dashboard or CLI, not as SQL migration
-- Included here for documentation

-- Create bucket (run this in Supabase Dashboard > Storage)
-- Bucket name: experience-photos
-- Public: true (photos are publicly accessible)
-- File size limit: 5MB
-- Allowed MIME types: image/jpeg, image/png, image/webp

-- Storage policies (configure in Dashboard or via API):

-- Policy: Users can upload photos to their own folder
-- Operation: INSERT
-- Target: authenticated users
-- Check: (bucket_id = 'experience-photos' AND (storage.foldername(name))[1] = auth.uid()::text)

-- Policy: Anyone can view photos (public bucket)
-- Operation: SELECT
-- Target: public
-- Check: bucket_id = 'experience-photos'

-- Policy: Users can delete their own photos
-- Operation: DELETE
-- Target: authenticated users
-- Check: (bucket_id = 'experience-photos' AND (storage.foldername(name))[1] = auth.uid()::text)

-- Example file structure:
-- experience-photos/
--   {user_id}/
--     {local_id}.jpg
--     {local_id}.png

-- Note: The actual bucket creation must be done via:
-- 1. Supabase Dashboard > Storage > New Bucket
-- 2. Supabase CLI: supabase storage create experience-photos
-- 3. API call to storage admin endpoint
