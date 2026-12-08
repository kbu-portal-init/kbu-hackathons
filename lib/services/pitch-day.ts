import "server-only";

import { updateTag } from "next/cache";
import type { ActionResult } from "@/lib/contracts/common";
import { ErrorCodes } from "@/lib/contracts/errors";
import type { PitchSessionDTO, ReorderPitchTeamsInput } from "@/lib/contracts/pitch-day";
import { getPitchSession } from "@/lib/data/pitch-day";
import { toPitchSessionDTO } from "@/lib/mappers/pitch-day";
import prisma from "@/lib/prisma";

const eligibleWhere = {
    registration: { status: "APPROVED" as const },
    archivedAt: null,
    submission: { status: "SUBMITTED" as const },
};
const include = {
    entries: {
        orderBy: { position: "asc" as const },
        include: {
            team: {
                include: {
                    members: {
                        select: { id: true, name: true, imageUrl: true },
                        orderBy: { createdAt: "asc" as const },
                    },
                    submission: {
                        select: {
                            title: true,
                            summary: true,
                            problem: true,
                            targetUsers: true,
                            solution: true,
                            technologyStack: true,
                            repositoryUrl: true,
                            demoUrl: true,
                            presentationUrl: true,
                            demoVideoUrl: true,
                            additionalNotes: true,
                        },
                    },
                },
            },
        },
    },
} as const;

function shuffle<T>(items: T[]): T[] {
    for (let i = items.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
}

async function replaceOrder(
    sessionId: string | null,
    teamIds: string[],
    actorId: string,
    action: string,
): Promise<ActionResult<PitchSessionDTO>> {
    try {
        const session = await prisma.$transaction(async (tx) => {
            const eligible = await tx.team.findMany({ where: eligibleWhere, select: { id: true } });
            const eligibleIds = new Set(eligible.map((team) => team.id));
            if (
                teamIds.length !== eligibleIds.size ||
                new Set(teamIds).size !== teamIds.length ||
                teamIds.some((id) => !eligibleIds.has(id))
            ) {
                throw new Error("INVALID_ORDER");
            }
            const current = sessionId ? await tx.pitchSession.findUnique({ where: { id: sessionId } }) : null;
            const pitchSession =
                current ?? (await tx.pitchSession.create({ data: { name: "Pitch Day 2", createdById: actorId } }));
            await tx.pitchSessionEntry.deleteMany({ where: { sessionId: pitchSession.id } });
            await tx.pitchSessionEntry.createMany({
                data: teamIds.map((teamId, position) => ({ sessionId: pitchSession.id, teamId, position })),
            });
            await tx.auditLog.create({
                data: { actorId, action, targetType: "PitchSession", targetId: pitchSession.id, details: { teamIds } },
            });
            return tx.pitchSession.findUniqueOrThrow({ where: { id: pitchSession.id }, include });
        });
        updateTag("pitch-day");
        return { ok: true, data: toPitchSessionDTO(session, teamIds.length, 0) };
    } catch (error) {
        return {
            ok: false,
            error: {
                code:
                    error instanceof Error && error.message === "INVALID_ORDER"
                        ? ErrorCodes.VALIDATION_ERROR
                        : ErrorCodes.UPDATE_FAILED,
                message: "Could not save the pitch order.",
            },
        };
    }
}

export async function spinPitchOrder(actorId: string): Promise<ActionResult<PitchSessionDTO>> {
    const current = await getPitchSession();
    const teams = await prisma.team.findMany({ where: eligibleWhere, select: { id: true } });
    return replaceOrder(current.id || null, shuffle(teams.map((team) => team.id)), actorId, "PITCH_ORDER_SPUN");
}

export async function reorderPitchOrder(input: ReorderPitchTeamsInput, actorId: string) {
    return replaceOrder(input.sessionId, input.teamIds, actorId, "PITCH_ORDER_REORDERED");
}
