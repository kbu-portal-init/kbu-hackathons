-- Prevent concurrent finalization from creating duplicate rows for one storage object.
CREATE UNIQUE INDEX "gallery_image_imageKey_key" ON "gallery_image"("imageKey");
