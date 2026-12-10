import "server-only";

import { revalidateTag } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import type { ActionResult } from "@/lib/contracts/common";
import type {
    GalleryActionResult,
    GalleryImageDTO,
    GalleryImageInput,
    GallerySettingsActionResult,
    ReviewGalleryImageInput,
    UpdateGallerySettingsInput,
} from "@/lib/contracts/gallery";
import { toGalleryImageDTO, toGallerySettingsDTO } from "@/lib/mappers/gallery";
import prisma from "@/lib/prisma";
import { isOwnedR2PublicUrl } from "@/lib/r2";

const galleryImageInclude = {
    team: {
        select: {
            displayName: true,
        },
    },
} as const;

function galleryError(error: unknown, code: string, message: string) {
    if (error instanceof Error) {
        switch (error.message) {
            case "GALLERY_IMAGE_NOT_FOUND":
                return { code: error.message, message: "Gallery image not found." };
            case "INVALID_GALLERY_IMAGE":
                return { code: error.message, message: "This image is not stored in the gallery upload area." };
            case "GALLERY_SETTINGS_FAILED":
                return { code: error.message, message: "Gallery settings could not be saved." };
        }
    }

    console.error(`[gallery] ${code}`, error);
    return { code, message };
}

function assertGalleryImage(input: GalleryImageInput, keyPrefix: string) {
    if (!isOwnedR2PublicUrl(input.imageUrl, keyPrefix) || !input.imageKey.startsWith(`${keyPrefix}/`)) {
        throw new Error("INVALID_GALLERY_IMAGE");
    }
}

async function createGalleryImage(
    input: GalleryImageInput,
    actorId: string,
    options: { teamId: string | null; keyPrefix: string; status: "PENDING" | "APPROVED" },
): Promise<GalleryActionResult> {
    try {
        assertGalleryImage(input, options.keyPrefix);

        const image = await prisma.$transaction(async (tx) => {
            const existing = await tx.galleryImage.findFirst({
                where: { imageKey: input.imageKey },
                include: galleryImageInclude,
            });
            if (existing) return existing;

            const created = await tx.galleryImage.create({
                data: {
                    teamId: options.teamId,
                    imageUrl: input.imageUrl,
                    imageKey: input.imageKey,
                    status: options.status,
                    submittedById: actorId,
                    ...(options.status === "APPROVED"
                        ? {
                              reviewedById: actorId,
                              reviewedAt: new Date(),
                          }
                        : {}),
                },
                include: galleryImageInclude,
            });

            await tx.auditLog.create({
                data: {
                    actorId,
                    action:
                        options.status === "APPROVED" ? "GALLERY_IMAGE_CREATED_APPROVED" : "GALLERY_IMAGE_SUBMITTED",
                    targetType: "GalleryImage",
                    targetId: created.id,
                    details: { teamId: options.teamId, imageKey: input.imageKey, status: options.status },
                },
            });

            return created;
        });

        revalidateTag("gallery", "max");
        return { ok: true, data: toGalleryImageDTO(image) };
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
            const existing = await findGalleryImageByKey(input.imageKey);
            if (existing) return { ok: true, data: existing };
        }

        return {
            ok: false,
            error: galleryError(
                error,
                "GALLERY_IMAGE_CREATE_FAILED",
                options.status === "APPROVED"
                    ? "Gallery image could not be added."
                    : "Gallery image request could not be submitted.",
            ),
        };
    }
}

export function submitTeamGalleryImage(
    input: GalleryImageInput,
    actorId: string,
    teamId: string,
): Promise<GalleryActionResult> {
    return createGalleryImage(input, actorId, {
        teamId,
        keyPrefix: `uploads/${teamId}/gallery`,
        status: "PENDING",
    });
}

export function createManagementGalleryImage(input: GalleryImageInput, actorId: string): Promise<GalleryActionResult> {
    return createGalleryImage(input, actorId, {
        teamId: null,
        keyPrefix: "uploads/gallery",
        status: "APPROVED",
    });
}

export async function findGalleryImageByKey(imageKey: string): Promise<GalleryImageDTO | null> {
    const image = await prisma.galleryImage.findUnique({
        where: { imageKey },
        include: galleryImageInclude,
    });

    return image ? toGalleryImageDTO(image) : null;
}

export async function reviewGalleryImage(
    input: ReviewGalleryImageInput,
    actorId: string,
): Promise<GalleryActionResult> {
    try {
        const image = await prisma.$transaction(async (tx) => {
            const current = await tx.galleryImage.findUnique({ where: { id: input.galleryImageId } });
            if (!current) throw new Error("GALLERY_IMAGE_NOT_FOUND");

            const updated = await tx.galleryImage.update({
                where: { id: current.id },
                data: {
                    status: input.status,
                    reviewedById: actorId,
                    reviewedAt: new Date(),
                    rejectionReason: input.status === "REJECTED" ? input.rejectionReason?.trim() || null : null,
                },
                include: galleryImageInclude,
            });

            await tx.auditLog.create({
                data: {
                    actorId,
                    action: `GALLERY_IMAGE_${input.status}`,
                    targetType: "GalleryImage",
                    targetId: updated.id,
                    details: { rejectionReason: updated.rejectionReason },
                },
            });

            return updated;
        });

        revalidateTag("gallery", "max");
        return { ok: true, data: toGalleryImageDTO(image) };
    } catch (error) {
        return { ok: false, error: galleryError(error, "GALLERY_IMAGE_REVIEW_FAILED", "Gallery image review failed.") };
    }
}

export async function saveGallerySettings(
    input: UpdateGallerySettingsInput,
    actorId: string,
): Promise<GallerySettingsActionResult> {
    try {
        const settings = await prisma.$transaction(async (tx) => {
            const saved = await tx.gallerySettings.upsert({
                where: { id: 1 },
                update: {
                    isEnabled: input.isEnabled,
                    sortBy: input.sortBy,
                },
                create: {
                    id: 1,
                    isEnabled: input.isEnabled,
                    sortBy: input.sortBy,
                },
            });

            await tx.auditLog.create({
                data: {
                    actorId,
                    action: "GALLERY_SETTINGS_UPDATED",
                    targetType: "GallerySettings",
                    targetId: "1",
                    details: { isEnabled: input.isEnabled, sortBy: input.sortBy },
                },
            });

            return saved;
        });

        revalidateTag("gallery", "max");
        return { ok: true, data: toGallerySettingsDTO(settings) };
    } catch (error) {
        return {
            ok: false,
            error: galleryError(error, "GALLERY_SETTINGS_FAILED", "Gallery settings could not be saved."),
        };
    }
}

export type GalleryServiceResult = ActionResult<GalleryImageDTO>;
