-- Update cache-control for existing immutable media objects in Supabase Storage.
-- Run this in the Supabase SQL editor if you want old files to benefit too.

BEGIN;

-- Preview the rows that will be affected.
SELECT
  bucket_id,
  COUNT(*) AS object_count
FROM storage.objects
WHERE bucket_id = 'samachara-files'
  AND (
    name LIKE 'pages/%'
    OR name LIKE 'thumbnails/%'
    OR name LIKE 'featured/%'
  )
GROUP BY bucket_id;

-- Make existing media objects cache for a year.
UPDATE storage.objects
SET cache_control = '31536000'
WHERE bucket_id = 'samachara-files'
  AND (
    name LIKE 'pages/%'
    OR name LIKE 'thumbnails/%'
    OR name LIKE 'featured/%'
  )
  AND cache_control IS DISTINCT FROM '31536000';

-- Verify the change.
SELECT
  bucket_id,
  cache_control,
  COUNT(*) AS object_count
FROM storage.objects
WHERE bucket_id = 'samachara-files'
  AND (
    name LIKE 'pages/%'
    OR name LIKE 'thumbnails/%'
    OR name LIKE 'featured/%'
  )
GROUP BY bucket_id, cache_control;

COMMIT;
