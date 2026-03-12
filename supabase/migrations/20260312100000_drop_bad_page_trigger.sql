-- The update_page_updated_at trigger calls update_updated_at_column() which
-- tries to set NEW.updated_at (snake_case), but the "Page" table uses camelCase
-- "updatedAt". This causes every prisma.page.update() to fail with:
--   "record new has no field updated_at"
-- Prisma already handles @updatedAt by writing updatedAt in the query directly,
-- so this trigger is both incorrect and unnecessary.
DROP TRIGGER IF EXISTS update_page_updated_at ON public."Page";
