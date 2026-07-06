CREATE TABLE "save_logs" (
    "id" TEXT NOT NULL,
    "boardId" TEXT NOT NULL,
    "boardName" TEXT NOT NULL,
    "cardCount" INTEGER NOT NULL DEFAULT 0,
    "savedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "save_logs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "save_logs_boardId_idx" ON "save_logs"("boardId");
CREATE INDEX "save_logs_savedAt_idx" ON "save_logs"("savedAt");

ALTER TABLE "save_logs"
ADD CONSTRAINT "save_logs_boardId_fkey"
FOREIGN KEY ("boardId") REFERENCES "boards"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
