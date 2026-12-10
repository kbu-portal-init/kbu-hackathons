import "server-only";

import { Prisma } from "@/generated/prisma/client";
import type {
    CreateWinnerInput,
    UpdateWinnerInput,
    WinnerActionResult,
    WinnerIdInput,
    WinnerPlacement,
} from "@/lib/contracts/winners";
import { mapWinnerShowToEvent } from "@/lib/mappers/winner-show";
import { mapWinnerToDTO, winnerWithSubmissionInclude } from "@/lib/mappers/winners";
import prisma from "@/lib/prisma";
import { isOwnedR2PublicUrl } from "@/lib/r2";
import { publishWinnerChangedEvent, publishWinnerShowEvent } from "@/lib/realtime/winner-show";
import { resetWinnerShowForPlacement } from "@/lib/services/winner-show";

function winnerError(error: unknown, fallbackCode: string, fallbackMessage: string) {
    if (error instanceof Error) {
        switch (error.message) {
            case "WINNER_NOT_FOUND":
                return { code: error.message, message: "Winner not found" };
            case "WINNER_INVALID_TRANSITION":
                return { code: error.message, message: "Invalid winner status transition" };
            case "WINNER_PLACEMENT_TAKEN":
                return { code: error.message, message: "That placement already has a winner." };
            case "WINNER_SUBMISSION_NOT_ELIGIBLE":
                return { code: error.message, message: "Choose a submitted team project." };
            case "WINNER_SUBMISSION_TAKEN":
                return { code: error.message, message: "That team project is already assigned to a winner." };
            case "INVALID_WINNER_IMAGE":
                return { code: error.message, message: "Invalid winner image." };
        }
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
            return { code: "WINNER_PLACEMENT_TAKEN", message: "That placement already has a winner." };
        }
    }

    console.error(`[winners] ${fallbackCode}`, error);
    return { code: fallbackCode, message: fallbackMessage };
}

function validateImage(imageUrl: string | undefined) {
    if (imageUrl && !isOwnedR2PublicUrl(imageUrl, "uploads/winners")) {
        throw new Error("INVALID_WINNER_IMAGE");
    }
}

function uniquePlacements(placements: WinnerPlacement[]) {
    return [...new Set(placements)];
}

async function ensureEligibleSubmission(tx: Prisma.TransactionClient, submissionId: string) {
    const submission = await tx.submission.findUnique({
        where: { id: submissionId },
        select: { status: true, team: { select: { archivedAt: true } } },
    });
    if (submission?.status !== "SUBMITTED" || submission.team.archivedAt !== null) {
        throw new Error("WINNER_SUBMISSION_NOT_ELIGIBLE");
    }
}

async function getWinnerWithSubmission(tx: Prisma.TransactionClient, winnerId: string) {
    return tx.winner.findUniqueOrThrow({ where: { id: winnerId }, include: winnerWithSubmissionInclude });
}

function mapConstraintError(error: unknown) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") return error;
    const target = String(error.meta?.target ?? "");
    return new Error(target.includes("submissionId") ? "WINNER_SUBMISSION_TAKEN" : "WINNER_PLACEMENT_TAKEN");
}

export async function createWinner(input: CreateWinnerInput, actorId: string): Promise<WinnerActionResult> {
    try {
        validateImage(input.imageUrl);
        const winner = await prisma.$transaction(async (tx) => {
            try {
                await ensureEligibleSubmission(tx, input.submissionId);
                const created = await tx.winner.create({
                    data: {
                        placement: input.placement,
                        submissionId: input.submissionId,
                        summary: input.summary || null,
                        imageUrl: input.imageUrl || null,
                        createdById: actorId,
                    },
                });
                await tx.auditLog.create({
                    data: {
                        actorId,
                        action: "WINNER_CREATED",
                        targetType: "Winner",
                        targetId: created.id,
                        details: { placement: created.placement, submissionId: created.submissionId },
                    },
                });
                return getWinnerWithSubmission(tx, created.id);
            } catch (error) {
                throw mapConstraintError(error);
            }
        });
        await publishWinnerChangedEvent({ placements: [winner.placement as WinnerPlacement] });
        return { ok: true, data: mapWinnerToDTO(winner) };
    } catch (error) {
        return { ok: false, error: winnerError(error, "WINNER_CREATION_FAILED", "Failed to create winner.") };
    }
}

export async function updateWinner(input: UpdateWinnerInput, actorId: string): Promise<WinnerActionResult> {
    try {
        validateImage(input.imageUrl);
        const result = await prisma.$transaction(async (tx) => {
            const current = await tx.winner.findUnique({ where: { id: input.winnerId } });
            if (!current) throw new Error("WINNER_NOT_FOUND");
            try {
                if (input.submissionId !== undefined && input.submissionId !== current.submissionId) {
                    await ensureEligibleSubmission(tx, input.submissionId);
                }
                const updated = await tx.winner.update({
                    where: { id: input.winnerId },
                    data: {
                        ...(input.placement !== undefined ? { placement: input.placement } : {}),
                        ...(input.submissionId !== undefined ? { submissionId: input.submissionId } : {}),
                        ...(input.summary !== undefined ? { summary: input.summary || null } : {}),
                        ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl || null } : {}),
                    },
                });
                await tx.auditLog.create({
                    data: {
                        actorId,
                        action: "WINNER_UPDATED",
                        targetType: "Winner",
                        targetId: updated.id,
                        details: { placement: updated.placement, submissionId: updated.submissionId },
                    },
                });
                const show =
                    current.placement !== updated.placement
                        ? await resetWinnerShowForPlacement(tx, current.placement as WinnerPlacement, actorId)
                        : null;
                return {
                    winner: await getWinnerWithSubmission(tx, updated.id),
                    show,
                    placements: uniquePlacements([current.placement, updated.placement]),
                };
            } catch (error) {
                throw mapConstraintError(error);
            }
        });
        if (result.show) await publishWinnerShowEvent(mapWinnerShowToEvent(result.show));
        await publishWinnerChangedEvent({ placements: result.placements });
        return { ok: true, data: mapWinnerToDTO(result.winner) };
    } catch (error) {
        return { ok: false, error: winnerError(error, "WINNER_UPDATE_FAILED", "Failed to update winner.") };
    }
}

async function transitionError(tx: Prisma.TransactionClient, id: string) {
    const exists = await tx.winner.findUnique({ where: { id }, select: { id: true } });
    return new Error(exists ? "WINNER_INVALID_TRANSITION" : "WINNER_NOT_FOUND");
}

export async function publishWinner(input: WinnerIdInput, actorId: string): Promise<WinnerActionResult> {
    try {
        const winner = await prisma.$transaction(async (tx) => {
            const result = await tx.winner.updateMany({
                where: { id: input.winnerId, status: "DRAFT" },
                data: { status: "PUBLISHED", stageReadyAt: new Date() },
            });
            if (result.count === 0) throw await transitionError(tx, input.winnerId);
            const published = await getWinnerWithSubmission(tx, input.winnerId);
            await tx.auditLog.create({
                data: { actorId, action: "WINNER_STAGE_READY", targetType: "Winner", targetId: published.id },
            });
            return published;
        });
        await publishWinnerChangedEvent({ placements: [winner.placement as WinnerPlacement] });
        return { ok: true, data: mapWinnerToDTO(winner) };
    } catch (error) {
        return { ok: false, error: winnerError(error, "WINNER_PUBLISH_FAILED", "Failed to publish winner.") };
    }
}

export async function archiveWinner(input: WinnerIdInput, actorId: string): Promise<WinnerActionResult> {
    try {
        const result = await prisma.$transaction(async (tx) => {
            await tx.$queryRaw`SELECT id FROM "winner" WHERE id = ${input.winnerId} FOR UPDATE`;
            const result = await tx.winner.updateMany({
                where: { id: input.winnerId, status: "PUBLISHED" },
                data: { status: "ARCHIVED", stageReadyAt: null, publishedAt: null },
            });
            if (result.count === 0) throw await transitionError(tx, input.winnerId);
            const archived = await getWinnerWithSubmission(tx, input.winnerId);
            await tx.auditLog.create({
                data: { actorId, action: "WINNER_ARCHIVED", targetType: "Winner", targetId: archived.id },
            });
            const show = await resetWinnerShowForPlacement(tx, archived.placement as WinnerPlacement, actorId);
            return { winner: archived, show };
        });
        if (result.show) await publishWinnerShowEvent(mapWinnerShowToEvent(result.show));
        await publishWinnerChangedEvent({ placements: [result.winner.placement as WinnerPlacement] });
        return { ok: true, data: mapWinnerToDTO(result.winner) };
    } catch (error) {
        return { ok: false, error: winnerError(error, "WINNER_ARCHIVE_FAILED", "Failed to archive winner.") };
    }
}

export async function unarchiveWinner(input: WinnerIdInput, actorId: string): Promise<WinnerActionResult> {
    try {
        const winner = await prisma.$transaction(async (tx) => {
            const result = await tx.winner.updateMany({
                where: { id: input.winnerId, status: "ARCHIVED" },
                data: { status: "PUBLISHED", stageReadyAt: new Date(), publishedAt: null },
            });
            if (result.count === 0) throw await transitionError(tx, input.winnerId);
            const published = await getWinnerWithSubmission(tx, input.winnerId);
            await tx.auditLog.create({
                data: { actorId, action: "WINNER_STAGE_READY", targetType: "Winner", targetId: published.id },
            });
            return published;
        });
        await publishWinnerChangedEvent({ placements: [winner.placement as WinnerPlacement] });
        return { ok: true, data: mapWinnerToDTO(winner) };
    } catch (error) {
        return { ok: false, error: winnerError(error, "WINNER_UNARCHIVE_FAILED", "Failed to unarchive winner.") };
    }
}

export async function publishWinnerToHome(input: WinnerIdInput, actorId: string): Promise<WinnerActionResult> {
    try {
        const winner = await prisma.$transaction(async (tx) => {
            const result = await tx.winner.updateMany({
                where: { id: input.winnerId, status: "PUBLISHED", stageReadyAt: { not: null }, publishedAt: null },
                data: { publishedAt: new Date() },
            });
            if (result.count === 0) throw await transitionError(tx, input.winnerId);
            const published = await getWinnerWithSubmission(tx, input.winnerId);
            await tx.auditLog.create({
                data: {
                    actorId,
                    action: "WINNER_HOME_PUBLISHED",
                    targetType: "Winner",
                    targetId: published.id,
                },
            });
            return published;
        });
        await publishWinnerChangedEvent({ placements: [winner.placement as WinnerPlacement] });
        return { ok: true, data: mapWinnerToDTO(winner) };
    } catch (error) {
        return {
            ok: false,
            error: winnerError(error, "WINNER_HOME_PUBLISH_FAILED", "Failed to publish winner to the homepage."),
        };
    }
}

export async function unpublishWinnerFromHome(input: WinnerIdInput, actorId: string): Promise<WinnerActionResult> {
    try {
        const winner = await prisma.$transaction(async (tx) => {
            const result = await tx.winner.updateMany({
                where: { id: input.winnerId, status: "PUBLISHED", publishedAt: { not: null } },
                data: { publishedAt: null },
            });
            if (result.count === 0) throw await transitionError(tx, input.winnerId);
            const unpublished = await getWinnerWithSubmission(tx, input.winnerId);
            await tx.auditLog.create({
                data: {
                    actorId,
                    action: "WINNER_HOME_UNPUBLISHED",
                    targetType: "Winner",
                    targetId: unpublished.id,
                },
            });
            return unpublished;
        });
        await publishWinnerChangedEvent({ placements: [winner.placement as WinnerPlacement] });
        return { ok: true, data: mapWinnerToDTO(winner) };
    } catch (error) {
        return {
            ok: false,
            error: winnerError(error, "WINNER_HOME_UNPUBLISH_FAILED", "Failed to hide winner from the homepage."),
        };
    }
}

export async function deleteWinner(input: WinnerIdInput, actorId: string): Promise<WinnerActionResult> {
    try {
        const winner = await prisma.$transaction(async (tx) => {
            const current = await tx.winner.findUnique({
                where: { id: input.winnerId },
                include: winnerWithSubmissionInclude,
            });
            if (!current) throw new Error("WINNER_NOT_FOUND");
            const deleted = await tx.winner.deleteMany({
                where: { id: current.id, status: "DRAFT" },
            });
            if (deleted.count === 0) throw await transitionError(tx, current.id);
            await tx.auditLog.create({
                data: { actorId, action: "WINNER_DELETED", targetType: "Winner", targetId: current.id },
            });
            return current;
        });
        await publishWinnerChangedEvent({ placements: [winner.placement as WinnerPlacement] });
        return { ok: true, data: mapWinnerToDTO(winner) };
    } catch (error) {
        return { ok: false, error: winnerError(error, "WINNER_DELETE_FAILED", "Failed to delete winner.") };
    }
}
