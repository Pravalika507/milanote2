-- CreateTable
CREATE TABLE IF NOT EXISTS "boards" (
    "id"        TEXT NOT NULL,
    "name"      TEXT NOT NULL DEFAULT 'Untitled Board',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "boards_pkey" PRIMARY KEY ("id")
);
CREATE TABLE IF NOT EXISTS "users"(
    "id"        TEXT NOT NULL,
	"name"      TEXT NOT NULL,
	"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
     CONSTRAINT "users_pkey"PRIMARY KEY("id")
);
-- CreateTable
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
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cards_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "cards" ADD CONSTRAINT "cards_boardId_fkey"
    FOREIGN KEY ("boardId") REFERENCES "boards"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
