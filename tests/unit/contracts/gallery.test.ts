import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
    galleryImageInputSchema,
    PUBLIC_GALLERY_PAGE_SIZE,
    publicGalleryQuerySchema,
    reviewGalleryImageSchema,
    updateGallerySettingsSchema,
} from "@/lib/contracts/gallery";
import {
    GALLERY_UPLOAD_BATCH_SIZE,
    GALLERY_UPLOAD_CONTENT_TYPE,
    galleryFinalizeRequestSchema,
    galleryPresignRequestSchema,
} from "@/lib/contracts/gallery-upload";

describe("gallery contracts", () => {
    it("accepts a gallery image upload reference", () => {
        const result = galleryImageInputSchema.safeParse({
            imageUrl: "https://media.example.test/uploads/gallery/image.webp",
            imageKey: "uploads/gallery/image.webp",
        });

        assert.equal(result.success, true);
    });

    it("requires an explicit review status", () => {
        const result = reviewGalleryImageSchema.safeParse({ galleryImageId: "gallery-1" });
        assert.equal(result.success, false);
    });

    it("limits settings to the supported sort fields", () => {
        assert.equal(updateGallerySettingsSchema.safeParse({ isEnabled: true, sortBy: "UPDATED_AT" }).success, true);
        assert.equal(updateGallerySettingsSchema.safeParse({ isEnabled: true, sortBy: "RANDOM" }).success, false);
    });

    it("defaults public gallery reads to an automatic batch size", () => {
        const result = publicGalleryQuerySchema.parse({});
        assert.equal(result.limit, PUBLIC_GALLERY_PAGE_SIZE);
        assert.equal(publicGalleryQuerySchema.safeParse({ limit: 49 }).success, false);
    });

    it("accepts only bounded optimized WEBP gallery upload batches", () => {
        const result = galleryPresignRequestSchema.safeParse({
            category: "team-gallery-image",
            files: [{ contentType: GALLERY_UPLOAD_CONTENT_TYPE, size: 1024 }],
        });
        assert.equal(result.success, true);
        assert.equal(
            galleryPresignRequestSchema.safeParse({
                category: "team-gallery-image",
                files: Array.from({ length: GALLERY_UPLOAD_BATCH_SIZE + 1 }, () => ({
                    contentType: GALLERY_UPLOAD_CONTENT_TYPE,
                    size: 1024,
                })),
            }).success,
            false,
        );
    });

    it("requires gallery finalize keys to stay within the supported categories", () => {
        assert.equal(
            galleryFinalizeRequestSchema.safeParse({ category: "gallery-image", keys: ["uploads/gallery/key.webp"] })
                .success,
            true,
        );
        assert.equal(
            galleryFinalizeRequestSchema.safeParse({ category: "submission", keys: ["uploads/key.webp"] }).success,
            false,
        );
    });
});
