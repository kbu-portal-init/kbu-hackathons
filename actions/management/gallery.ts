"use server";

import { requireOrganizerOrAdmin } from "@/lib/auth/guards";
import type {
    GalleryActionResult,
    GalleryListActionResult,
    GallerySettingsActionResult,
    ListGalleryImagesInput,
} from "@/lib/contracts/gallery";
import {
    galleryImageInputSchema,
    listGalleryImagesSchema,
    reviewGalleryImageSchema,
    updateGallerySettingsSchema,
} from "@/lib/contracts/gallery";
import { listGalleryImages as listGalleryImagesData } from "@/lib/data/gallery";
import {
    createManagementGalleryImage,
    reviewGalleryImage as reviewGalleryImageService,
    saveGallerySettings as saveGallerySettingsService,
} from "@/lib/services/gallery";
import { toFieldErrors } from "@/lib/validation/zod";

export async function listGalleryImages(input: unknown): Promise<GalleryListActionResult> {
    await requireOrganizerOrAdmin();
    const parsed = listGalleryImagesSchema.safeParse(input);

    if (!parsed.success) {
        return {
            ok: false,
            error: {
                code: "VALIDATION_ERROR",
                message: "Invalid gallery filters",
                fieldErrors: toFieldErrors(parsed.error),
            },
        };
    }

    try {
        return { ok: true, data: await listGalleryImagesData(parsed.data as ListGalleryImagesInput) };
    } catch (error) {
        console.error("[gallery] list failed", error);
        return {
            ok: false,
            error: { code: "GALLERY_LIST_FAILED", message: "Failed to load gallery images." },
        };
    }
}

export async function createGalleryImage(input: unknown): Promise<GalleryActionResult> {
    const session = await requireOrganizerOrAdmin();
    const parsed = galleryImageInputSchema.safeParse(input);

    if (!parsed.success) {
        return {
            ok: false,
            error: {
                code: "VALIDATION_ERROR",
                message: "Invalid gallery image",
                fieldErrors: toFieldErrors(parsed.error),
            },
        };
    }

    return createManagementGalleryImage(parsed.data, session.user.id);
}

export async function reviewGalleryImage(input: unknown): Promise<GalleryActionResult> {
    const session = await requireOrganizerOrAdmin();
    const parsed = reviewGalleryImageSchema.safeParse(input);

    if (!parsed.success) {
        return {
            ok: false,
            error: {
                code: "VALIDATION_ERROR",
                message: "Invalid gallery review",
                fieldErrors: toFieldErrors(parsed.error),
            },
        };
    }

    return reviewGalleryImageService(parsed.data, session.user.id);
}

export async function saveGallerySettings(input: unknown): Promise<GallerySettingsActionResult> {
    const session = await requireOrganizerOrAdmin();
    const parsed = updateGallerySettingsSchema.safeParse(input);

    if (!parsed.success) {
        return {
            ok: false,
            error: {
                code: "VALIDATION_ERROR",
                message: "Invalid gallery settings",
                fieldErrors: toFieldErrors(parsed.error),
            },
        };
    }

    return saveGallerySettingsService(parsed.data, session.user.id);
}
