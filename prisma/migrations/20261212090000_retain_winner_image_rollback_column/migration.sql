BEGIN;

-- Keep the legacy column available while the new release is inside its rollback window.
ALTER TABLE "winner" ADD COLUMN IF NOT EXISTS "imageUrl" TEXT;

-- Restore the copied override so the previous release remains usable if it is rolled back.
UPDATE "winner" AS w
SET "imageUrl" = NULLIF(BTRIM(t."teamImageUrl"), '')
FROM "submission" AS s
JOIN "team" AS t ON t.id = s."teamId"
WHERE w."submissionId" = s.id
  AND w."imageUrl" IS NULL
  AND t."teamImageUrl" IS NOT NULL;

COMMIT;
