-- CreateTable
CREATE TABLE "credit_category" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "credit_category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "credit_member" (
    "id" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT,
    "imageUrl" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "credit_member_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "credit_category_sortOrder_idx" ON "credit_category"("sortOrder");

-- CreateIndex
CREATE INDEX "credit_member_categoryId_sortOrder_idx" ON "credit_member"("categoryId", "sortOrder");

-- AddForeignKey
ALTER TABLE "credit_member" ADD CONSTRAINT "credit_member_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "credit_category"("id") ON DELETE CASCADE ON UPDATE CASCADE;
