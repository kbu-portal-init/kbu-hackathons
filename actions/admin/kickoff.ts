"use server";

import { requireAdmin } from "@/lib/auth/guards";
import type { ActionResult } from "@/lib/contracts/common";
import { ErrorCodes } from "@/lib/contracts/errors";
import type { KickoffConfigDTO, UpdateKickoffData } from "@/lib/contracts/kickoff";
import { updateKickoffSchema } from "@/lib/contracts/kickoff";
import { fetchKickoffConfig, upsertKickoff as upsertKickoffService } from "@/lib/services/kickoff";
import { toFieldErrors } from "@/lib/validation/zod";

export async function getKickoffConfig(): Promise<ActionResult<KickoffConfigDTO | null>> {
    await requireAdmin();
    const config = await fetchKickoffConfig();
    return { ok: true, data: config };
}

export async function updateKickoff(input: unknown): Promise<ActionResult<UpdateKickoffData>> {
    const session = await requireAdmin();
    const parsed = updateKickoffSchema.safeParse(input);
    if (!parsed.success) {
        return {
            ok: false,
            error: {
                code: ErrorCodes.VALIDATION_ERROR,
                message: "Invalid kickoff configuration",
                fieldErrors: toFieldErrors(parsed.error),
            },
        };
    }
    return upsertKickoffService(parsed.data, session.user.id);
}
