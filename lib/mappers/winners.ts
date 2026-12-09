import type { Winner } from "@/generated/prisma/client";
import type { PublicWinnerDTO, WinnerDTO, WinnerPlacement, WinnerStatus } from "@/lib/contracts/winners";

export function mapWinnerToDTO(winner: Winner): WinnerDTO {
    return {
        id: winner.id,
        placement: winner.placement as WinnerPlacement,
        teamName: winner.teamName,
        projectName: winner.projectName,
        summary: winner.summary,
        imageUrl: winner.imageUrl,
        status: winner.status as WinnerStatus,
        publishedAt: winner.publishedAt?.toISOString() ?? null,
        createdById: winner.createdById,
        createdAt: winner.createdAt.toISOString(),
        updatedAt: winner.updatedAt.toISOString(),
    };
}

export function mapWinnerToPublicDTO(winner: Winner): PublicWinnerDTO {
    const { createdById: _createdById, status: _status, ...publicWinner } = mapWinnerToDTO(winner);
    return publicWinner;
}
