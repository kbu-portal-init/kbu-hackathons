import "server-only";

import type { ListResult } from "@/lib/contracts/common";
import { DEFAULT_PAGE_SIZE } from "@/lib/contracts/common";
import type { ListWinnerInput, PublicWinnerDTO, WinnerDTO } from "@/lib/contracts/winners";
import { mapWinnerToDTO, mapWinnerToPublicDTO } from "@/lib/mappers/winners";
import prisma from "@/lib/prisma";

export async function listWinners(input: ListWinnerInput): Promise<ListResult<WinnerDTO>> {
    const page = input.page ?? 1;
    const pageSize = input.pageSize ?? DEFAULT_PAGE_SIZE;
    const skip = (page - 1) * pageSize;
    const where = input.status ? { status: input.status } : {};
    const [winners, total] = await Promise.all([
        prisma.winner.findMany({
            where,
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
    const winner = await prisma.winner.findUnique({ where: { id: winnerId } });
    return winner ? mapWinnerToDTO(winner) : null;
}

export async function listPublicWinners(): Promise<{
    revealAt: string | null;
    items: PublicWinnerDTO[];
}> {
    const [settings, winners] = await Promise.all([
        prisma.eventSettings.findUnique({ where: { id: 1 }, select: { winnerRevealAt: true } }),
        prisma.winner.findMany({
            where: { status: "PUBLISHED" },
            orderBy: { placement: "asc" },
        }),
    ]);

    const revealAt = settings?.winnerRevealAt?.toISOString() ?? null;
    const revealed = revealAt === null || new Date(revealAt).getTime() <= Date.now();

    return {
        revealAt,
        items: revealed ? winners.map(mapWinnerToPublicDTO) : [],
    };
}
