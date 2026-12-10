import "server-only";

import type { WinnerShowDTO } from "@/lib/contracts/winners";
import { mapWinnerShowToDTO } from "@/lib/mappers/winner-show";
import prisma from "@/lib/prisma";

export const WINNER_SHOW_ID = "winner-show-2026";

export async function getWinnerShow(): Promise<WinnerShowDTO> {
    const session = await prisma.winnerShowSession.findUnique({ where: { id: WINNER_SHOW_ID } });
    if (session) return mapWinnerShowToDTO(session);

    return {
        id: WINNER_SHOW_ID,
        phase: "IDLE",
        activePlacement: null,
        revision: 0,
        updatedAt: new Date(0).toISOString(),
    };
}
