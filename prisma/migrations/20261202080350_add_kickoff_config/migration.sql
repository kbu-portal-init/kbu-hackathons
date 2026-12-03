-- CreateTable
CREATE TABLE "kickoff_config" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "revealAt" TIMESTAMPTZ(3) NOT NULL,
    "headline" TEXT NOT NULL,
    "subtitle" TEXT,
    "detail" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "kickoff_config_pkey" PRIMARY KEY ("id")
);
