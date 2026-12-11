BEGIN;

ALTER TABLE "team" ADD COLUMN "teamImageUrl" TEXT;

UPDATE "team" AS t
SET "teamImageUrl" = NULLIF(BTRIM(w."imageUrl"), '')
FROM "winner" AS w
JOIN "submission" AS s ON s.id = w."submissionId"
WHERE t.id = s."teamId" AND w."imageUrl" IS NOT NULL;

ALTER TABLE "winner" DROP COLUMN "imageUrl";

COMMIT;
