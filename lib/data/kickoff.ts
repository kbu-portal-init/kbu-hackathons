import "server-only";

import { unstable_cache } from "next/cache";
import type { KickoffConfigDTO, KickoffStageDTO } from "@/lib/contracts/kickoff";
import { toKickoffConfigDTO, toKickoffStageDTO } from "@/lib/mappers/kickoff";
import prisma from "@/lib/prisma";

// Admin read: rare, and the form wants the freshest values. Not cached.
export async function getKickoffConfig(): Promise<KickoffConfigDTO | null> {
    const record = await prisma.kickoffConfig.findUnique({ where: { id: 1 } });
    return record ? toKickoffConfigDTO(record) : null;
}

// Cached row as plain JSON (dates as ISO): unstable_cache may not revive Date
// objects. The revealed state is never cached — it is derived per request from
// the wall clock below, so a TTL cannot serve stale content across revealAt.
// Admin saves call revalidateTag("kickoff", "max"); the TTL only covers direct
// DB edits (worst case 300s stale).
type CachedKickoffRecord = {
    id: number;
    revealAt: string;
    headline: string;
    subtitle: string | null;
    detail: string | null;
    createdAt: string;
    updatedAt: string;
};

const getCachedKickoffRecord = unstable_cache(
    async (): Promise<CachedKickoffRecord | null> => {
        const record = await prisma.kickoffConfig.findUnique({ where: { id: 1 } });
        if (!record) return null;
        return {
            id: record.id,
            revealAt: record.revealAt.toISOString(),
            headline: record.headline,
            subtitle: record.subtitle,
            detail: record.detail,
            createdAt: record.createdAt.toISOString(),
            updatedAt: record.updatedAt.toISOString(),
        };
    },
    ["kickoff-config"],
    { revalidate: 300, tags: ["kickoff"] },
);

export async function getKickoffStage(): Promise<KickoffStageDTO | null> {
    const record = await getCachedKickoffRecord();
    if (!record) return null;
    return toKickoffStageDTO(
        {
            ...record,
            revealAt: new Date(record.revealAt),
            createdAt: new Date(record.createdAt),
            updatedAt: new Date(record.updatedAt),
        },
        new Date(),
    );
}
