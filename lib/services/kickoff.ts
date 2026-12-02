import "server-only";

import { revalidateTag } from "next/cache";
import type { ActionResult } from "@/lib/contracts/common";
import { ErrorCodes } from "@/lib/contracts/errors";
import type { KickoffConfigDTO, UpdateKickoffData, UpdateKickoffInput } from "@/lib/contracts/kickoff";
import { getKickoffConfig } from "@/lib/data/kickoff";
import prisma from "@/lib/prisma";

export async function fetchKickoffConfig(): Promise<KickoffConfigDTO | null> {
    return getKickoffConfig();
}

export async function upsertKickoff(
    input: UpdateKickoffInput,
    actorId: string,
): Promise<ActionResult<UpdateKickoffData>> {
    try {
        await prisma.$transaction(async (tx) => {
            await tx.kickoffConfig.upsert({
                where: { id: 1 },
                update: {
                    revealAt: input.revealAt,
                    headline: input.headline,
                    subtitle: input.subtitle ?? null,
                    detail: input.detail ?? null,
                },
                create: {
                    id: 1,
                    revealAt: input.revealAt,
                    headline: input.headline,
                    subtitle: input.subtitle ?? null,
                    detail: input.detail ?? null,
                },
            });

            await tx.auditLog.create({
                data: {
                    actorId,
                    action: "KICKOFF_CONFIG_UPSERTED",
                    targetType: "KickoffConfig",
                    targetId: "1",
                    details: { revealAt: input.revealAt.toISOString(), headline: input.headline },
                },
            });
        });
        revalidateTag("kickoff", "max");
    } catch {
        return {
            ok: false,
            error: { code: ErrorCodes.UPSERT_FAILED, message: "Failed to save kickoff configuration." },
        };
    }

    return { ok: true, data: { id: 1 } };
}
