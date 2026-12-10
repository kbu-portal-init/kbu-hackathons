import type { Prisma } from "@/generated/prisma/client";
import type { PublicWinnerDTO, WinnerDTO, WinnerPlacement, WinnerStatus } from "@/lib/contracts/winners";

export const winnerWithSubmissionInclude = {
    submission: {
        select: {
            id: true,
            teamId: true,
            title: true,
            team: { select: { displayName: true, imageUrl: true } },
        },
    },
} satisfies Prisma.WinnerInclude;

export type WinnerWithSubmission = Prisma.WinnerGetPayload<{ include: typeof winnerWithSubmissionInclude }>;

export function mapWinnerToDTO(winner: WinnerWithSubmission): WinnerDTO {
    return {
        id: winner.id,
        placement: winner.placement as WinnerPlacement,
        submissionId: winner.submissionId,
        teamId: winner.submission.teamId,
        teamName: winner.submission.team.displayName,
        projectName: winner.submission.title,
        summary: winner.summary,
        imageUrl: winner.imageUrl ?? winner.submission.team.imageUrl,
        imageOverrideUrl: winner.imageUrl,
        status: winner.status as WinnerStatus,
        stageReadyAt: winner.stageReadyAt?.toISOString() ?? null,
        publishedAt: winner.publishedAt?.toISOString() ?? null,
        createdById: winner.createdById,
        createdAt: winner.createdAt.toISOString(),
        updatedAt: winner.updatedAt.toISOString(),
    };
}

export function mapWinnerToPublicDTO(winner: WinnerWithSubmission): PublicWinnerDTO {
    const {
        createdById: _createdById,
        status: _status,
        stageReadyAt: _stageReadyAt,
        submissionId: _submissionId,
        teamId: _teamId,
        imageOverrideUrl: _imageOverrideUrl,
        ...publicWinner
    } = mapWinnerToDTO(winner);
    return publicWinner;
}
