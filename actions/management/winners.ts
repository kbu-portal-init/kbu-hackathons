"use server";

import { requireOrganizerOrAdmin } from "@/lib/auth/guards";
import type {
    ListWinnerInput,
    PublicWinnerListActionResult,
    WinnerActionResult,
    WinnerListActionResult,
    WinnerSubmissionOptionsActionResult,
} from "@/lib/contracts/winners";
import { CreateWinnerInputSchema, ListWinnerSchema, updateWinnerSchema, winnerIdSchema } from "@/lib/contracts/winners";
import { listPublicWinners, listWinnerSubmissionOptions, listWinners } from "@/lib/data/winners";
import {
    archiveWinner as archiveWinnerService,
    createWinner as createWinnerService,
    deleteWinner as deleteWinnerService,
    publishWinner as publishWinnerService,
    publishWinnerToHome as publishWinnerToHomeService,
    unarchiveWinner as unarchiveWinnerService,
    unpublishWinnerFromHome as unpublishWinnerFromHomeService,
    updateWinner as updateWinnerService,
} from "@/lib/services/winners";
import { toFieldErrors } from "@/lib/validation/zod";

export async function listWinnersAction(input: unknown): Promise<WinnerListActionResult> {
    await requireOrganizerOrAdmin();
    const parsed = ListWinnerSchema.safeParse(input);
    if (!parsed.success) {
        return {
            ok: false,
            error: {
                code: "VALIDATION_ERROR",
                message: "Invalid winner filters",
                fieldErrors: toFieldErrors(parsed.error),
            },
        };
    }
    try {
        return { ok: true, data: await listWinners(parsed.data as ListWinnerInput) };
    } catch (error) {
        console.error("[winners] list failed", error);
        return { ok: false, error: { code: "WINNER_LIST_FAILED", message: "Failed to load winners." } };
    }
}

export async function createWinner(input: unknown): Promise<WinnerActionResult> {
    const session = await requireOrganizerOrAdmin();
    const parsed = CreateWinnerInputSchema.safeParse(input);
    if (!parsed.success)
        return {
            ok: false,
            error: {
                code: "VALIDATION_ERROR",
                message: "Invalid winner data",
                fieldErrors: toFieldErrors(parsed.error),
            },
        };
    return createWinnerService(parsed.data, session.user.id);
}

export async function updateWinner(input: unknown): Promise<WinnerActionResult> {
    const session = await requireOrganizerOrAdmin();
    const parsed = updateWinnerSchema.safeParse(input);
    if (!parsed.success)
        return {
            ok: false,
            error: {
                code: "VALIDATION_ERROR",
                message: "Invalid winner data",
                fieldErrors: toFieldErrors(parsed.error),
            },
        };
    return updateWinnerService(parsed.data, session.user.id);
}

async function withId(
    input: unknown,
    action: (id: { winnerId: string }, actorId: string) => Promise<WinnerActionResult>,
) {
    const session = await requireOrganizerOrAdmin();
    const parsed = winnerIdSchema.safeParse(input);
    if (!parsed.success)
        return {
            ok: false,
            error: { code: "VALIDATION_ERROR", message: "Invalid winner ID", fieldErrors: toFieldErrors(parsed.error) },
        } as WinnerActionResult;
    return action(parsed.data, session.user.id);
}

export async function publishWinner(input: unknown) {
    return withId(input, publishWinnerService);
}
export async function publishWinnerToHome(input: unknown) {
    return withId(input, publishWinnerToHomeService);
}
export async function unpublishWinnerFromHome(input: unknown) {
    return withId(input, unpublishWinnerFromHomeService);
}
export async function archiveWinner(input: unknown) {
    return withId(input, archiveWinnerService);
}
export async function unarchiveWinner(input: unknown) {
    return withId(input, unarchiveWinnerService);
}
export async function deleteWinner(input: unknown) {
    return withId(input, deleteWinnerService);
}

export async function listPublishedWinners(): Promise<PublicWinnerListActionResult> {
    try {
        return { ok: true, data: await listPublicWinners() };
    } catch (error) {
        console.error("[winners] public list failed", error);
        return { ok: false, error: { code: "WINNER_LIST_FAILED", message: "Failed to load winners." } };
    }
}

export async function listWinnerSubmissionOptionsAction(): Promise<WinnerSubmissionOptionsActionResult> {
    await requireOrganizerOrAdmin();
    try {
        return { ok: true, data: await listWinnerSubmissionOptions() };
    } catch (error) {
        console.error("[winners] submission options failed", error);
        return {
            ok: false,
            error: { code: "WINNER_SUBMISSIONS_FAILED", message: "Failed to load submitted projects." },
        };
    }
}
