ALTER TABLE "winner" ADD COLUMN "submissionId" TEXT;

UPDATE "winner" AS w
SET "submissionId" = s."id"
FROM "submission" AS s
JOIN "team" AS t ON t."id" = s."teamId"
WHERE t."displayName" = w."teamName"
  AND s."title" = w."projectName";

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM "winner" WHERE "submissionId" IS NULL) THEN
        RAISE EXCEPTION 'Cannot link every winner to a submission. Map legacy winner team/project values before applying this migration.';
    END IF;
END $$;

ALTER TABLE "winner" ALTER COLUMN "submissionId" SET NOT NULL;
ALTER TABLE "winner" ADD CONSTRAINT "winner_submissionId_key" UNIQUE ("submissionId");
ALTER TABLE "winner"
    ADD CONSTRAINT "winner_submissionId_fkey"
    FOREIGN KEY ("submissionId") REFERENCES "submission"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "winner" DROP COLUMN "teamName";
ALTER TABLE "winner" DROP COLUMN "projectName";
