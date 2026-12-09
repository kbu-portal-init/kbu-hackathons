-- CreateEnum
CREATE TYPE "WinnerStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "WinnerPlacement" AS ENUM ('FIRST_RUNNER_UP', 'WINNER', 'SECOND_RUNNER_UP');

-- AlterTable
ALTER TABLE "event_settings" ADD COLUMN "winnerRevealAt" TIMESTAMPTZ(3);

-- CreateTable
CREATE TABLE "winner" (
    "id" TEXT NOT NULL,
    "placement" "WinnerPlacement" NOT NULL,
    "teamName" TEXT NOT NULL,
    "projectName" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "imageUrl" TEXT,
    "status" "WinnerStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMPTZ(3),
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "winner_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "winner_placement_key" ON "winner"("placement");
CREATE INDEX "winner_status_publishedAt_idx" ON "winner"("status", "publishedAt");
CREATE INDEX "winner_createdById_idx" ON "winner"("createdById");

-- AddForeignKey
ALTER TABLE "winner" ADD CONSTRAINT "winner_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
