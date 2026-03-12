-- Add pdf_url column to pages table for storing PDF downloads
ALTER TABLE public.pages ADD COLUMN IF NOT EXISTS pdf_url text;

-- Add cover_image_url to editions for cover page support
ALTER TABLE public.editions ADD COLUMN IF NOT EXISTS cover_image_url text;