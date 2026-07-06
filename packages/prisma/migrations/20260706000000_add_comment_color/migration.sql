-- Persist the color selected for each individual comment.
ALTER TABLE "comments"
ADD COLUMN "color" TEXT NOT NULL DEFAULT '#ffffff';
