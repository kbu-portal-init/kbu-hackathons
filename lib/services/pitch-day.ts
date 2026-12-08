import "server-only";

import { updateTag } from "next/cache";
import type { ActionResult } from "@/lib/contracts/common";
import { ErrorCodes } from "@/lib/contracts/errors";
import type { PitchSessionDTO, ReorderPitchTeamsInput } from "@/lib/contracts/pitch-day";
import { eligibleWhere, sessionInclude } from "@/lib/data/pitch-day";
import { toPitchSessionDTO } from "@/lib/mappers/pitch-day";
import prisma from "@/lib/prisma";

function shuffle<T>(items: T[]): T[] {
    for (let i = items.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
}

async function replaceOrder(actorId: string, input?: ReorderPitchTeamsInput): Promise<ActionResult<PitchSessionDTO>> {
    try {
        const data = await prisma.$transaction(
            async (tx) => {
                // Lock before discovery so concurrent first draws share one session.
                await tx.$executeRaw`SELECT pg_advisory_xact_lock(532, 2)`;
                const current = await tx.pitchSession.findFirst({
                    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
                    include: { entries: { select: { teamId: true } } },
                });
                const eligible = await tx.team.findMany({
                    where: eligibleWhere,
                    select: { id: true },
                    orderBy: { id: "asc" },
                });
                const eligibleIds = new Set(eligible.map((team) => team.id));
                let teamIds: string[];
                if (input) {
                    const requested = new Set(input.teamIds);
                    const savedEligible = current?.entries.filter((entry) => eligibleIds.has(entry.teamId)) ?? [];
                    if (
                        !current ||
                        current.id !== input.sessionId ||
                        requested.size !== input.teamIds.length ||
                        input.teamIds.some((id) => !eligibleIds.has(id)) ||
                        savedEligible.some((entry) => !requested.has(entry.teamId))
                    ) {
                        throw new Error("INVALID_ORDER");
                    }
                    teamIds = [
                        ...input.teamIds,
                        ...eligible.filter((team) => !requested.has(team.id)).map((team) => team.id),
                    ];
                } else {
                    if (eligible.length === 0) throw new Error("INVALID_ORDER");
                    teamIds = shuffle(eligible.map((team) => team.id));
                }
                const pitchSession =
                    current ??
                    (await tx.pitchSession.create({
                        data: { id: "pitch-day-2", name: "Pitch Day 2", createdById: actorId },
                    }));
                await tx.pitchSessionEntry.deleteMany({ where: { sessionId: pitchSession.id } });
                await tx.pitchSessionEntry.createMany({
                    data: teamIds.map((teamId, position) => ({ sessionId: pitchSession.id, teamId, position })),
                });
                await tx.auditLog.create({
                    data: {
                        actorId,
                        action: input ? "PITCH_ORDER_REORDERED" : "PITCH_ORDER_SPUN",
                        targetType: "PitchSession",
                        targetId: pitchSession.id,
                        details: { teamIds },
                    },
                });
                const saved = await tx.pitchSession.findUniqueOrThrow({
                    where: { id: pitchSession.id },
                    include: sessionInclude,
                });
                const approvedCount = await tx.team.count({
                    where: { registration: { status: "APPROVED" }, archivedAt: null },
                });
                const submittedCount = await tx.team.count({ where: eligibleWhere });
                return toPitchSessionDTO(saved, approvedCount, approvedCount - submittedCount);
            },
            { timeout: 15000 },
        );
        updateTag("pitch-day");
        return { ok: true, data };
    } catch (error) {
        return {
            ok: false,
            error: {
                code:
                    error instanceof Error && error.message === "INVALID_ORDER"
                        ? ErrorCodes.VALIDATION_ERROR
                        : ErrorCodes.UPDATE_FAILED,
                message: "Could not save the pitch order. Refresh the list and try again.",
            },
        };
    }
}

export async function spinPitchOrder(actorId: string): Promise<ActionResult<PitchSessionDTO>> {
    return replaceOrder(actorId);
}

export async function reorderPitchOrder(input: ReorderPitchTeamsInput, actorId: string) {
    return replaceOrder(actorId, input);
}
