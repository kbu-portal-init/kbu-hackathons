import "server-only";

import type { ListResult } from "@/lib/contracts/common";
import { DEFAULT_PAGE_SIZE } from "@/lib/contracts/common";
import type {
    ListWinnerInput,
    PublicWinnerDTO,
    WinnerDTO,
    WinnerPlacement,
    WinnerPodiumDTO,
    WinnerSubmissionOptionDTO,
} from "@/lib/contracts/winners";
import { mapWinnerToDTO, mapWinnerToPublicDTO, winnerWithSubmissionInclude } from "@/lib/mappers/winners";
import prisma from "@/lib/prisma";

export async function listWinners(input: ListWinnerInput): Promise<ListResult<WinnerDTO>> {
    const page = input.page ?? 1;
    const pageSize = input.pageSize ?? DEFAULT_PAGE_SIZE;
    const skip = (page - 1) * pageSize;
    const where = input.status ? { status: input.status } : {};
    const [winners, total] = await Promise.all([
        prisma.winner.findMany({
            where,
            include: winnerWithSubmissionInclude,
            orderBy: [{ placement: "asc" }, { createdAt: "desc" }],
            skip,
            take: pageSize,
        }),
        prisma.winner.count({ where }),
    ]);

    return {
        items: winners.map(mapWinnerToDTO),
        meta: { total, page, pageSize, hasNextPage: skip + winners.length < total },
    };
}

export async function getWinnerById(winnerId: string): Promise<WinnerDTO | null> {
    const winner = await prisma.winner.findUnique({ where: { id: winnerId }, include: winnerWithSubmissionInclude });
    return winner ? mapWinnerToDTO(winner) : null;
}

export async function getWinnerPreviewById(winnerId: string): Promise<PublicWinnerDTO | null> {
    const winner = await prisma.winner.findUnique({ where: { id: winnerId }, include: winnerWithSubmissionInclude });
    return winner ? mapWinnerToPublicDTO(winner) : null;
}

export async function getStageReadyWinnerByPlacement(placement: WinnerPlacement): Promise<PublicWinnerDTO | null> {
    const winner = await prisma.winner.findUnique({
        where: { placement, status: "PUBLISHED", stageReadyAt: { not: null } },
        include: winnerWithSubmissionInclude,
    });
    return winner ? mapWinnerToPublicDTO(winner) : null;
}

export async function getWinnerPodium(): Promise<WinnerPodiumDTO> {
    const records = await prisma.winner.findMany({
        where: { status: "PUBLISHED", stageReadyAt: { not: null } },
        include: winnerWithSubmissionInclude,
        orderBy: { placement: "asc" },
    });
    const byPlacement = new Map(records.map((record) => [record.placement, record]));
    const winner = byPlacement.get("WINNER");
    const firstRunnerUp = byPlacement.get("FIRST_RUNNER_UP");
    const secondRunnerUp = byPlacement.get("SECOND_RUNNER_UP");

    return {
        readyCount: byPlacement.size,
        winners:
            winner && firstRunnerUp && secondRunnerUp
                ? {
                      WINNER: mapWinnerToPublicDTO(winner),
                      FIRST_RUNNER_UP: mapWinnerToPublicDTO(firstRunnerUp),
                      SECOND_RUNNER_UP: mapWinnerToPublicDTO(secondRunnerUp),
                  }
                : null,
    };
}

export async function listPublicWinners(): Promise<{
    revealAt: string | null;
    revealed: boolean;
    items: PublicWinnerDTO[];
}> {
    const [settings, winners] = await Promise.all([
        prisma.eventSettings.findUnique({ where: { id: 1 }, select: { winnerRevealAt: true } }),
        prisma.winner.findMany({
            where: { status: "PUBLISHED", publishedAt: { not: null } },
            include: winnerWithSubmissionInclude,
            orderBy: { placement: "asc" },
        }),
    ]);

    const revealAt = settings?.winnerRevealAt?.toISOString() ?? null;
    const revealed = revealAt === null || new Date(revealAt).getTime() <= Date.now();

    return {
        revealAt,
        revealed,
        items: revealed ? winners.map(mapWinnerToPublicDTO) : [],
    };
}

export async function listWinnerSubmissionOptions(): Promise<WinnerSubmissionOptionDTO[]> {
    const submissions = await prisma.submission.findMany({
        where: { OR: [{ team: { archivedAt: null } }, { winner: { isNot: null } }] },
        orderBy: [{ team: { displayName: "asc" } }, { title: "asc" }],
        select: {
            id: true,
            title: true,
            status: true,
            team: { select: { displayName: true, imageUrl: true, teamImageUrl: true } },
            winner: { select: { id: true } },
        },
    });

    return submissions.map((submission) => ({
        id: submission.id,
        teamName: submission.team.displayName,
        projectName: submission.title,
        teamImageUrl: submission.team.teamImageUrl ?? submission.team.imageUrl,
        status: submission.status,
        winnerId: submission.winner?.id ?? null,
    }));
}
