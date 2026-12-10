-- Keep protected-stage readiness independent from homepage publication.
ALTER TABLE "winner" ADD COLUMN "stageReadyAt" TIMESTAMPTZ(3);

-- Existing published winners were already eligible for the protected stage.
UPDATE "winner"
SET "stageReadyAt" = COALESCE("publishedAt", "createdAt")
WHERE "status" = 'PUBLISHED';

CREATE INDEX "winner_status_stageReadyAt_idx" ON "winner"("status", "stageReadyAt");
