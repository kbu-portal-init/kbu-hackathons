import "server-only";

import { requireOrganizerOrAdmin } from "@/lib/auth/guards";
import type { ActionResult } from "@/lib/contracts/common";
import type { UpdateTeamPhotoInput } from "@/lib/contracts/teams";
import prisma from "@/lib/prisma";
import { isOwnedR2PublicUrl } from "@/lib/r2";
import { publishWinnerChangedEvent } from "@/lib/realtime/winner-show";

export async function updateTeamPhoto(input: UpdateTeamPhotoInput): Promise<ActionResult<UpdateTeamPhotoInput>> {
    const session = await requireOrganizerOrAdmin();
    if (input.teamImageUrl && !isOwnedR2PublicUrl(input.teamImageUrl, `uploads/team-photos/${input.teamId}`)) {
        return { ok: false, error: { code: "VALIDATION_ERROR", message: "Upload a photo for this team first." } };
    }

    try {
        const result = await prisma.$transaction(async (tx) => {
            const team = await tx.team.findUnique({
                where: { id: input.teamId },
                select: { id: true, teamImageUrl: true },
            });
            if (!team) return null;

            await tx.team.update({ where: { id: team.id }, data: { teamImageUrl: input.teamImageUrl } });
            await tx.auditLog.create({
                data: {
                    actorId: session.user.id,
                    action: input.teamImageUrl ? "TEAM_PHOTO_UPDATED" : "TEAM_PHOTO_REMOVED",
                    targetType: "Team",
                    targetId: team.id,
                    details: { previous: team.teamImageUrl, updated: input.teamImageUrl },
                },
            });
            return tx.winner.findMany({
                where: { submission: { teamId: team.id } },
                select: { placement: true },
            });
        });

        if (!result) return { ok: false, error: { code: "TEAM_NOT_FOUND", message: "Team not found." } };
        if (result.length) await publishWinnerChangedEvent({ placements: result.map((winner) => winner.placement) });
        return { ok: true, data: { teamId: input.teamId, teamImageUrl: input.teamImageUrl } };
    } catch (error) {
        console.error("[team-photo] update failed", error);
        return { ok: false, error: { code: "UPDATE_FAILED", message: "Could not save the team photo." } };
    }
}
