import type { GalleryImageDTO, GalleryPublicImageDTO, GallerySettingsDTO } from "@/lib/contracts/gallery";

type GalleryImageRecord = {
    id: string;
    teamId: string | null;
    imageUrl: string;
    imageKey: string;
    status: GalleryImageDTO["status"];
    rejectionReason: string | null;
    createdAt: Date;
    updatedAt: Date;
    team?: { displayName: string } | null;
};

type GallerySettingsRecord = {
    id: number;
    isEnabled: boolean;
    sortBy: GallerySettingsDTO["sortBy"];
    updatedAt: Date;
};

export function toGalleryImageDTO(record: GalleryImageRecord): GalleryImageDTO {
    return {
        id: record.id,
        teamId: record.teamId,
        teamName: record.team?.displayName ?? null,
        imageUrl: record.imageUrl,
        imageKey: record.imageKey,
        status: record.status,
        rejectionReason: record.rejectionReason,
        createdAt: record.createdAt.toISOString(),
        updatedAt: record.updatedAt.toISOString(),
    };
}

export function toGalleryPublicImageDTO(record: Pick<GalleryImageRecord, "id" | "imageUrl">): GalleryPublicImageDTO {
    return {
        id: record.id,
        imageUrl: record.imageUrl,
    };
}

export function toGallerySettingsDTO(record: GallerySettingsRecord): GallerySettingsDTO {
    return {
        id: 1,
        isEnabled: record.isEnabled,
        sortBy: record.sortBy,
        updatedAt: record.updatedAt.toISOString(),
    };
}
