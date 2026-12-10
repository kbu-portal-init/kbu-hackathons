import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import type {
    WinnerPlacement,
    WinnerShowActionResult,
    WinnerShowPhase,
    WinnerShowPlacementInput,
} from "@/lib/contracts/winners";
import { getWinnerShow, WINNER_SHOW_ID } from "@/lib/data/winner-show";
import { mapWinnerShowToDTO, mapWinnerShowToEvent } from "@/lib/mappers/winner-show";
import prisma from "@/lib/prisma";
import { publishWinnerShowEvent } from "@/lib/realtime/winner-show";

function showError(error: unknown) {
    if (error instanceof Error) {
        if (error.message === "WINNER_SHOW_WINNER_NOT_READY") {
            return { code: error.message, message: "Publish this placement before sending it to the stage." };
        }
    }

    console.error("[winner-show] transition failed", error);
    return { code: "WINNER_SHOW_UPDATE_FAILED", message: "Could not update the winner reveal." };
}

export async function transitionWinnerShow(
    phase: WinnerShowPhase,
    input: WinnerShowPlacementInput | undefined,
    actorId: string,
): Promise<WinnerShowActionResult> {
    try {
        const activePlacement = input?.placement ?? null;
        if (phase !== "IDLE" && phase !== "FINISHED" && !activePlacement) {
            throw new Error("WINNER_SHOW_WINNER_NOT_READY");
        }

        const session = await prisma.$transaction(async (tx) => {
            if (activePlacement) {
                await tx.$queryRaw`
                    SELECT id
                    FROM "winner"
                    WHERE placement = ${activePlacement}
                    FOR UPDATE
                `;
                const winner = await tx.winner.findUnique({
                    where: { placement: activePlacement },
                    select: { status: true, stageReadyAt: true },
                });
                if (winner?.status !== "PUBLISHED" || !winner.stageReadyAt) {
                    throw new Error("WINNER_SHOW_WINNER_NOT_READY");
                }
            }

            const current = await tx.winnerShowSession.findUnique({ where: { id: WINNER_SHOW_ID } });
            const updated = current
                ? await tx.winnerShowSession.update({
                      where: { id: WINNER_SHOW_ID },
                      data: { phase, activePlacement, revision: { increment: 1 }, updatedById: actorId },
                  })
                : await tx.winnerShowSession.create({
                      data: { id: WINNER_SHOW_ID, phase, activePlacement, revision: 1, updatedById: actorId },
                  });

            await tx.auditLog.create({
                data: {
                    actorId,
                    action: `WINNER_SHOW_${phase}`,
                    targetType: "WinnerShowSession",
                    targetId: WINNER_SHOW_ID,
                    details: { phase, activePlacement, revision: updated.revision },
                },
            });

            return updated;
        });

        await publishWinnerShowEvent(mapWinnerShowToEvent(session));
        return { ok: true, data: mapWinnerShowToDTO(session) };
    } catch (error) {
        return { ok: false, error: showError(error) };
    }
}

export async function resetWinnerShowForPlacement(
    tx: Prisma.TransactionClient,
    placement: WinnerPlacement,
    actorId: string,
) {
    const result = await tx.winnerShowSession.updateMany({
        where: { id: WINNER_SHOW_ID, activePlacement: placement },
        data: { phase: "IDLE", activePlacement: null, revision: { increment: 1 }, updatedById: actorId },
    });
    if (result.count === 0) return null;

    const updated = await tx.winnerShowSession.findUniqueOrThrow({ where: { id: WINNER_SHOW_ID } });

    await tx.auditLog.create({
        data: {
            actorId,
            action: "WINNER_SHOW_AUTO_RESET",
            targetType: "WinnerShowSession",
            targetId: WINNER_SHOW_ID,
            details: { reason: "WINNER_ARCHIVED", placement, revision: updated.revision },
        },
    });

    return updated;
}

export async function readWinnerShow(): Promise<WinnerShowActionResult> {
    try {
        return { ok: true, data: await getWinnerShow() };
    } catch (error) {
        console.error("[winner-show] read failed", error);
        return { ok: false, error: { code: "WINNER_SHOW_READ_FAILED", message: "Could not load the winner reveal." } };
    }
}
