import { z } from "zod";
import { MAX_IMAGE_SIZE } from "@/lib/contracts/storage";

export const GALLERY_UPLOAD_BATCH_SIZE = 20;
export const GALLERY_UPLOAD_CONTENT_TYPE = "image/webp" as const;

export const galleryUploadCategorySchema = z.enum(["gallery-image", "team-gallery-image"]);
export type GalleryUploadCategory = z.infer<typeof galleryUploadCategorySchema>;

export const galleryUploadFileSchema = z.object({
    contentType: z.literal(GALLERY_UPLOAD_CONTENT_TYPE),
    size: z.number().int().positive().max(MAX_IMAGE_SIZE),
});

export const galleryPresignRequestSchema = z.object({
    category: galleryUploadCategorySchema,
    files: z.array(galleryUploadFileSchema).min(1).max(GALLERY_UPLOAD_BATCH_SIZE),
});

export const galleryFinalizeRequestSchema = z.object({
    category: galleryUploadCategorySchema,
    keys: z.array(z.string().trim().min(1).max(512)).min(1).max(GALLERY_UPLOAD_BATCH_SIZE),
});

export type GalleryPresignRequest = z.infer<typeof galleryPresignRequestSchema>;
export type GalleryFinalizeRequest = z.infer<typeof galleryFinalizeRequestSchema>;
