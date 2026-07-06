-- Store uploaded file contents in PostgreSQL instead of the application filesystem.
-- Nullable preserves metadata created before this migration.
ALTER TABLE "uploads"
ADD COLUMN IF NOT EXISTS "data" BYTEA;
