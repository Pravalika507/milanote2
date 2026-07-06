-- Complete database structure for the Milanote canvas application.
-- Canvas elements (including drawings, lines, and shapes) are Card rows;
-- their type-specific values are stored in the JSONB content column.

CREATE TABLE IF NOT EXISTS "boards" (
    "id"        TEXT NOT NULL,
    "name"      TEXT NOT NULL DEFAULT 'Untitled Board',
    "viewState" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "boards_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "cards" (
    "id"        TEXT NOT NULL,
    "boardId"   TEXT NOT NULL,
    "type"      TEXT NOT NULL,
    "x"         DOUBLE PRECISION NOT NULL DEFAULT 100,
    "y"         DOUBLE PRECISION NOT NULL DEFAULT 100,
    "width"     DOUBLE PRECISION NOT NULL DEFAULT 220,
    "height"    DOUBLE PRECISION NOT NULL DEFAULT 160,
    "content"   JSONB NOT NULL DEFAULT '{}',
    "zIndex"    INTEGER NOT NULL DEFAULT 1,
    "locked"    BOOLEAN NOT NULL DEFAULT false,
    "deletedAt" TIMESTAMP(3),
    "deletedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "cards_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "cards_boardId_fkey" FOREIGN KEY ("boardId")
        REFERENCES "boards"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "comments" (
    "id"        TEXT NOT NULL,
    "cardId"    TEXT NOT NULL,
    "text"      TEXT NOT NULL,
    "author"    TEXT NOT NULL DEFAULT 'You',
    "assignee"  TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "comments_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "comments_cardId_fkey" FOREIGN KEY ("cardId")
        REFERENCES "cards"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "uploads" (
    "id"           TEXT NOT NULL,
    "filename"     TEXT NOT NULL,
    "originalName" TEXT NOT NULL DEFAULT '',
    "url"          TEXT NOT NULL,
    "mimeType"     TEXT NOT NULL DEFAULT '',
    "size"         INTEGER NOT NULL DEFAULT 0,
    "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "uploads_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "cards_boardId_idx" ON "cards"("boardId");
CREATE INDEX IF NOT EXISTS "cards_deletedAt_idx" ON "cards"("deletedAt");
CREATE INDEX IF NOT EXISTS "comments_cardId_idx" ON "comments"("cardId");
