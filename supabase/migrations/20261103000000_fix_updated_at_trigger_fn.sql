-- Root-cause fix for "record new has no field updated_at" (hit Page, MagazineIssue, now User).
-- Prisma tables use camelCase "updatedAt"; legacy tables use snake_case updated_at.
-- Make the shared trigger function work for both instead of dropping triggers per table.
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  IF to_jsonb(NEW) ? 'updated_at' THEN
    NEW := jsonb_populate_record(NEW, jsonb_build_object('updated_at', now()));
  ELSIF to_jsonb(NEW) ? 'updatedAt' THEN
    NEW := jsonb_populate_record(NEW, jsonb_build_object('updatedAt', now()));
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;
