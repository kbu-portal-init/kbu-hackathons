import { z } from "zod";
import type { ActionResult, ListActionResult, PageInput } from "@/lib/contracts/common";

export const GalleryImageStatusSchema = z.enum(["PENDING", "APPROVED", "REJECTED", "ARCHIVED"]);
export const GallerySortBySchema = z.enum(["CREATED_AT", "UPDATED_AT"]);

export type GalleryImageStatus = z.infer<typeof GalleryImageStatusSchema>;
export type GallerySortBy = z.infer<typeof GallerySortBySchema>;

export const galleryImageInputSchema = z.object({
    imageUrl: z.url("Invalid image URL"),
    imageKey: z.string().trim().min(1, "Image key is required"),
});

export type GalleryImageInput = z.infer<typeof galleryImageInputSchema>;

export const galleryImageIdSchema = z.object({
    galleryImageId: z.string().trim().min(1, "Gallery image ID is required"),
});

export const reviewGalleryImageSchema = galleryImageIdSchema.extend({
    status: z.enum(["APPROVED", "REJECTED", "ARCHIVED"]),
    rejectionReason: z.string().trim().max(500).optional(),
});

export type ReviewGalleryImageInput = z.infer<typeof reviewGalleryImageSchema>;

export const updateGallerySettingsSchema = z.object({
    isEnabled: z.boolean(),
    sortBy: GallerySortBySchema,
});

export type UpdateGallerySettingsInput = z.infer<typeof updateGallerySettingsSchema>;

export const listGalleryImagesSchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
    status: GalleryImageStatusSchema.optional(),
});

export const PUBLIC_GALLERY_PAGE_SIZE = 24;

export const publicGalleryQuerySchema = z.object({
    cursor: z.string().trim().min(1).max(1024).optional(),
    limit: z.coerce.number().int().min(1).max(48).default(PUBLIC_GALLERY_PAGE_SIZE),
});

export type ListGalleryImagesInput = z.infer<typeof listGalleryImagesSchema> & PageInput;
export type PublicGalleryQuery = z.infer<typeof publicGalleryQuerySchema>;

export type GalleryImageDTO = {
    id: string;
    teamId: string | null;
    teamName: string | null;
    imageUrl: string;
    imageKey: string;
    status: GalleryImageStatus;
    rejectionReason: string | null;
    createdAt: string;
    updatedAt: string;
};

export type GalleryPublicImageDTO = Pick<GalleryImageDTO, "id" | "imageUrl">;

export type GallerySettingsDTO = {
    id: 1;
    isEnabled: boolean;
    sortBy: GallerySortBy;
    updatedAt: string;
};

export type GalleryActionResult = ActionResult<GalleryImageDTO>;
export type GalleryListActionResult = ListActionResult<GalleryImageDTO>;
export type GallerySettingsActionResult = ActionResult<GallerySettingsDTO>;

export type PublicGalleryPageResult = {
    items: GalleryPublicImageDTO[];
    nextCursor: string | null;
    hasMore: boolean;
};

export type PublicGalleryResult = PublicGalleryPageResult & {
    settings: GallerySettingsDTO;
};
