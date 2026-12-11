"use server";

import { revalidatePath } from "next/cache";
import { requireOrganizerOrAdmin } from "@/lib/auth/guards";
import type { ActionResult } from "@/lib/contracts/common";
import { type UpdateTeamPhotoInput, updateTeamPhotoSchema } from "@/lib/contracts/teams";
import { updateTeamPhoto as updateTeamPhotoService } from "@/lib/services/team-photo";
import { toFieldErrors } from "@/lib/validation/zod";

export async function updateTeamPhoto(input: unknown): Promise<ActionResult<UpdateTeamPhotoInput>> {
    await requireOrganizerOrAdmin();
    const parsed = updateTeamPhotoSchema.safeParse(input);
    if (!parsed.success) {
        return {
            ok: false,
            error: {
                code: "VALIDATION_ERROR",
                message: "Invalid team photo details.",
                fieldErrors: toFieldErrors(parsed.error),
            },
        };
    }
    const result = await updateTeamPhotoService(parsed.data);
    if (result.ok) {
        revalidatePath(`/panel/teams/${parsed.data.teamId}`);
        revalidatePath("/panel/winners", "layout");
        revalidatePath("/winner-stage", "layout");
        revalidatePath("/");
    }
    return result;
}
