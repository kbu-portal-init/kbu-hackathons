-- CreateEnum
CREATE TYPE "GallerySortBy" AS ENUM ('CREATED_AT', 'UPDATED_AT');

-- CreateEnum
CREATE TYPE "GalleryImageStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'ARCHIVED');

-- CreateTable
CREATE TABLE "gallery_settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "isEnabled" BOOLEAN NOT NULL DEFAULT false,
    "sortBy" "GallerySortBy" NOT NULL DEFAULT 'CREATED_AT',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "gallery_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gallery_image" (
    "id" TEXT NOT NULL,
    "teamId" TEXT,
    "imageUrl" TEXT NOT NULL,
    "imageKey" TEXT NOT NULL,
    "status" "GalleryImageStatus" NOT NULL DEFAULT 'PENDING',
    "submittedById" TEXT NOT NULL,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMPTZ(3),
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "gallery_image_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "gallery_image_status_createdAt_idx" ON "gallery_image"("status", "createdAt");
CREATE INDEX "gallery_image_teamId_status_idx" ON "gallery_image"("teamId", "status");
CREATE INDEX "gallery_image_updatedAt_idx" ON "gallery_image"("updatedAt");

-- AddForeignKey
ALTER TABLE "gallery_image" ADD CONSTRAINT "gallery_image_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "team"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "gallery_image" ADD CONSTRAINT "gallery_image_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "gallery_image" ADD CONSTRAINT "gallery_image_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Migration must keep this singleton constrained like the other singleton settings tables.
ALTER TABLE "gallery_settings" ADD CONSTRAINT "gallery_settings_singleton_id_check" CHECK ("id" = 1);
