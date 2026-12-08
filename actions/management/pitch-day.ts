"use server";

import { requireOrganizerOrAdmin } from "@/lib/auth/guards";
import type { ActionResult } from "@/lib/contracts/common";
import { ErrorCodes } from "@/lib/contracts/errors";
import type { PitchSessionDTO } from "@/lib/contracts/pitch-day";
import { reorderPitchTeamsSchema } from "@/lib/contracts/pitch-day";
import { getPitchSession } from "@/lib/data/pitch-day";
import { reorderPitchOrder, spinPitchOrder } from "@/lib/services/pitch-day";
import { toFieldErrors } from "@/lib/validation/zod";

export async function getPitchDay(): Promise<ActionResult<PitchSessionDTO>> {
    await requireOrganizerOrAdmin();
    return { ok: true, data: await getPitchSession() };
}

export async function spinPitchDay(): Promise<ActionResult<PitchSessionDTO>> {
    const session = await requireOrganizerOrAdmin();
    return spinPitchOrder(session.user.id);
}

export async function reorderPitchDay(input: unknown): Promise<ActionResult<PitchSessionDTO>> {
    const session = await requireOrganizerOrAdmin();
    const parsed = reorderPitchTeamsSchema.safeParse(input);
    if (!parsed.success)
        return {
            ok: false,
            error: {
                code: ErrorCodes.VALIDATION_ERROR,
                message: "Invalid pitch order",
                fieldErrors: toFieldErrors(parsed.error),
            },
        };
    return reorderPitchOrder(parsed.data, session.user.id);
}
