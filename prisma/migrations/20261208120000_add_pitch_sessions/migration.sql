CREATE TABLE "pitch_session" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT 'Pitch Day 2',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "pitch_session_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "pitch_session_entry" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "pitch_session_entry_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "pitch_session_entry_sessionId_teamId_key" ON "pitch_session_entry"("sessionId", "teamId");
CREATE UNIQUE INDEX "pitch_session_entry_sessionId_position_key" ON "pitch_session_entry"("sessionId", "position");
CREATE INDEX "pitch_session_createdById_idx" ON "pitch_session"("createdById");
CREATE INDEX "pitch_session_entry_teamId_idx" ON "pitch_session_entry"("teamId");

ALTER TABLE "pitch_session" ADD CONSTRAINT "pitch_session_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "pitch_session_entry" ADD CONSTRAINT "pitch_session_entry_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "pitch_session"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "pitch_session_entry" ADD CONSTRAINT "pitch_session_entry_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "team"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
