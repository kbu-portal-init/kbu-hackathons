"use server";

import { requireOrganizerOrAdmin } from "@/lib/auth/guards";
import type { ActionResult } from "@/lib/contracts/common";
import type { WinnerShowActionResult, WinnerShowDTO, WinnerShowPlacementInput } from "@/lib/contracts/winners";
import { WinnerShowPlacementSchema } from "@/lib/contracts/winners";
import { readWinnerShow, transitionWinnerShow } from "@/lib/services/winner-show";
import { toFieldErrors } from "@/lib/validation/zod";

export async function getWinnerShow(): Promise<WinnerShowActionResult> {
    await requireOrganizerOrAdmin();
    return readWinnerShow();
}

function parsePlacement(
    input: unknown,
):
    | { ok: true; data: WinnerShowPlacementInput }
    | { ok: false; error: NonNullable<Extract<ActionResult<WinnerShowDTO>, { ok: false }>["error"]> } {
    const parsed = WinnerShowPlacementSchema.safeParse(input);
    if (parsed.success) return { ok: true, data: parsed.data };
    return {
        ok: false,
        error: {
            code: "VALIDATION_ERROR",
            message: "Choose a winner placement.",
            fieldErrors: toFieldErrors(parsed.error),
        },
    };
}

async function runTransition(phase: "OPEN" | "REVEAL", input: unknown) {
    const session = await requireOrganizerOrAdmin();
    const parsed = parsePlacement(input);
    if (!parsed.ok) return parsed;
    return transitionWinnerShow(phase, parsed.data, session.user.id);
}

export async function openWinnerShow(input: unknown) {
    return runTransition("OPEN", input);
}

export async function revealWinnerShow(input: unknown) {
    return runTransition("REVEAL", input);
}

export async function resetWinnerShow() {
    const session = await requireOrganizerOrAdmin();
    return transitionWinnerShow("IDLE", undefined, session.user.id);
}

export async function finishWinnerShow() {
    const session = await requireOrganizerOrAdmin();
    return transitionWinnerShow("FINISHED", undefined, session.user.id);
}
