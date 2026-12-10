-- CreateEnum
CREATE TYPE "WinnerShowPhase" AS ENUM ('IDLE', 'OPEN', 'REVEAL', 'PHOTO', 'FINISHED');

-- CreateTable
CREATE TABLE "winner_show_session" (
    "id" TEXT NOT NULL DEFAULT 'winner-show-2026',
    "phase" "WinnerShowPhase" NOT NULL DEFAULT 'IDLE',
    "activePlacement" "WinnerPlacement",
    "revision" INTEGER NOT NULL DEFAULT 0,
    "updatedById" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "winner_show_session_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "winner_show_session_updatedAt_idx" ON "winner_show_session"("updatedAt");
CREATE INDEX "winner_show_session_updatedById_idx" ON "winner_show_session"("updatedById");

-- Enforce the single-event controller row.
ALTER TABLE "winner_show_session" ADD CONSTRAINT "winner_show_session_singleton_id_check" CHECK ("id" = 'winner-show-2026');

-- AddForeignKey
ALTER TABLE "winner_show_session" ADD CONSTRAINT "winner_show_session_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
