-- Replace the enum without the removed photo phase.
-- Existing photo sessions continue as an active reveal instead of becoming unavailable.
BEGIN;

ALTER TABLE "winner_show_session" ALTER COLUMN "phase" DROP DEFAULT;

CREATE TYPE "WinnerShowPhase_new" AS ENUM ('IDLE', 'OPEN', 'REVEAL', 'FINISHED');

ALTER TABLE "winner_show_session"
    ALTER COLUMN "phase" TYPE "WinnerShowPhase_new"
    USING (
        CASE
            WHEN "phase"::text = 'PHOTO' THEN 'REVEAL'
            ELSE "phase"::text
        END
    )::"WinnerShowPhase_new";

ALTER TABLE "winner_show_session" ALTER COLUMN "phase" SET DEFAULT 'IDLE';

DROP TYPE "WinnerShowPhase";
ALTER TYPE "WinnerShowPhase_new" RENAME TO "WinnerShowPhase";

COMMIT;
