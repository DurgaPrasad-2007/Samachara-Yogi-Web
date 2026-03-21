-- Drop problematic triggers on MagazineIssue table
-- The update_updated_at_column() function uses snake_case (NEW.updated_at)
-- but MagazineIssue table uses camelCase (updatedAt), causing "column new does not exist" error.
-- Prisma @updatedAt already handles this automatically, so no trigger is needed.

DROP TRIGGER IF EXISTS update_magazine_issue_updated_at ON public."MagazineIssue";
DROP TRIGGER IF EXISTS update_magazineissue_updated_at ON public."MagazineIssue";

-- Also ensure these don't exist with alternative naming
DROP TRIGGER IF EXISTS update_MagazineIssue_updated_at ON public."MagazineIssue";
DROP TRIGGER IF EXISTS "MagazineIssue_updated_at" ON public."MagazineIssue";
