import "server-only";

import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import type { ListResult } from "@/lib/contracts/common";
import { DEFAULT_PAGE_SIZE } from "@/lib/contracts/common";
import type {
    GalleryImageDTO,
    GalleryPublicImageDTO,
    GallerySettingsDTO,
    ListGalleryImagesInput,
    PublicGalleryQuery,
    PublicGalleryResult,
} from "@/lib/contracts/gallery";
import { GallerySortBySchema, PUBLIC_GALLERY_PAGE_SIZE } from "@/lib/contracts/gallery";
import { toGalleryImageDTO, toGalleryPublicImageDTO, toGallerySettingsDTO } from "@/lib/mappers/gallery";
import prisma from "@/lib/prisma";

const publicGalleryCursorSchema = z.object({
    sortBy: GallerySortBySchema,
    value: z.string().datetime(),
    id: z.string().min(1),
});

type PublicGalleryCursor = z.infer<typeof publicGalleryCursorSchema>;

export class InvalidGalleryCursorError extends Error {
    constructor() {
        super("Invalid gallery cursor");
        this.name = "InvalidGalleryCursorError";
    }
}

export class ExpiredGalleryCursorError extends Error {
    constructor() {
        super("Gallery cursor expired after a sort change");
        this.name = "ExpiredGalleryCursorError";
    }
}

function encodePublicGalleryCursor(cursor: PublicGalleryCursor) {
    return Buffer.from(JSON.stringify(cursor), "utf8").toString("base64url");
}

function decodePublicGalleryCursor(value: string): PublicGalleryCursor {
    try {
        const result = publicGalleryCursorSchema.safeParse(
            JSON.parse(Buffer.from(value, "base64url").toString("utf8")),
        );
        if (!result.success) throw new InvalidGalleryCursorError();
        return result.data;
    } catch {
        throw new InvalidGalleryCursorError();
    }
}

const galleryImageInclude = {
    team: {
        select: {
            displayName: true,
        },
    },
} as const;

export async function getGallerySettings(): Promise<GallerySettingsDTO | null> {
    const settings = await prisma.gallerySettings.findUnique({ where: { id: 1 } });
    return settings ? toGallerySettingsDTO(settings) : null;
}

export async function listGalleryImages(input: ListGalleryImagesInput): Promise<ListResult<GalleryImageDTO>> {
    const page = input.page ?? 1;
    const pageSize = input.pageSize ?? DEFAULT_PAGE_SIZE;
    const skip = (page - 1) * pageSize;
    const where = input.status ? { status: input.status } : {};

    const [images, total] = await Promise.all([
        prisma.galleryImage.findMany({
            where,
            include: galleryImageInclude,
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            skip,
            take: pageSize,
        }),
        prisma.galleryImage.count({ where }),
    ]);

    return {
        items: images.map(toGalleryImageDTO),
        meta: {
            total,
            page,
            pageSize,
            hasNextPage: skip + images.length < total,
        },
    };
}

export async function listTeamGalleryImages(teamId: string): Promise<GalleryImageDTO[]> {
    const images = await prisma.galleryImage.findMany({
        where: { teamId },
        include: galleryImageInclude,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });

    return images.map(toGalleryImageDTO);
}

export async function getGalleryImageForDownload(galleryImageId: string): Promise<GalleryPublicImageDTO | null> {
    const settings = await prisma.gallerySettings.findUnique({ where: { id: 1 }, select: { isEnabled: true } });
    if (!settings?.isEnabled) return null;

    const image = await prisma.galleryImage.findFirst({
        where: {
            id: galleryImageId,
            status: "APPROVED",
        },
        select: {
            id: true,
            imageUrl: true,
        },
    });

    return image ? toGalleryPublicImageDTO(image) : null;
}

export async function getPublicGallery(input: Partial<PublicGalleryQuery> = {}): Promise<PublicGalleryResult> {
    const settings = await getGallerySettings();
    const resolvedSettings =
        settings ??
        ({
            id: 1,
            isEnabled: false,
            sortBy: "CREATED_AT",
            updatedAt: new Date(0).toISOString(),
        } satisfies GallerySettingsDTO);

    if (!resolvedSettings.isEnabled) {
        return { settings: resolvedSettings, items: [], nextCursor: null, hasMore: false };
    }

    const cursor = input.cursor ? decodePublicGalleryCursor(input.cursor) : null;
    if (cursor && cursor.sortBy !== resolvedSettings.sortBy) {
        throw new ExpiredGalleryCursorError();
    }

    const sortField = resolvedSettings.sortBy === "UPDATED_AT" ? "updatedAt" : "createdAt";
    const orderBy: Prisma.GalleryImageOrderByWithRelationInput[] =
        resolvedSettings.sortBy === "UPDATED_AT"
            ? [{ updatedAt: "desc" }, { id: "desc" }]
            : [{ createdAt: "desc" }, { id: "desc" }];

    const cursorWhere: Prisma.GalleryImageWhereInput | undefined = cursor
        ? {
              OR: [
                  { [sortField]: { lt: new Date(cursor.value) } },
                  { [sortField]: new Date(cursor.value), id: { lt: cursor.id } },
              ],
          }
        : undefined;

    const pageSize = input.limit ?? PUBLIC_GALLERY_PAGE_SIZE;
    const images = await prisma.galleryImage.findMany({
        where: {
            status: "APPROVED",
            ...cursorWhere,
        },
        select: {
            id: true,
            imageUrl: true,
            createdAt: true,
            updatedAt: true,
        },
        orderBy,
        take: pageSize + 1,
    });

    const hasMore = images.length > pageSize;
    const pageImages = hasMore ? images.slice(0, pageSize) : images;
    const lastImage = pageImages.at(-1);
    const nextCursor =
        hasMore && lastImage
            ? encodePublicGalleryCursor({
                  sortBy: resolvedSettings.sortBy,
                  value: lastImage[sortField].toISOString(),
                  id: lastImage.id,
              })
            : null;

    return {
        settings: resolvedSettings,
        items: pageImages.map(toGalleryPublicImageDTO),
        nextCursor,
        hasMore,
    };
}
