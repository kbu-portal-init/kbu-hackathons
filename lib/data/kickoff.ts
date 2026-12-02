import "server-only";

import type { KickoffConfigDTO, KickoffStageDTO } from "@/lib/contracts/kickoff";
import { toKickoffConfigDTO, toKickoffStageDTO } from "@/lib/mappers/kickoff";
import prisma from "@/lib/prisma";

// Not cached: the revealed state flips with wall-clock time, so any cache
// window could serve unrevealed content after revealAt. Single-row read.
export async function getKickoffConfig(): Promise<KickoffConfigDTO | null> {
    const record = await prisma.kickoffConfig.findUnique({ where: { id: 1 } });
    return record ? toKickoffConfigDTO(record) : null;
}

export async function getKickoffStage(): Promise<KickoffStageDTO | null> {
    const record = await prisma.kickoffConfig.findUnique({ where: { id: 1 } });
    return record ? toKickoffStageDTO(record) : null;
}
