import "server-only";

import { Prisma } from "@/generated/prisma/client";
import type { CreateWinnerInput, UpdateWinnerInput, WinnerActionResult, WinnerIdInput } from "@/lib/contracts/winners";
import { mapWinnerToDTO } from "@/lib/mappers/winners";
import prisma from "@/lib/prisma";
import { isOwnedR2PublicUrl } from "@/lib/r2";

function winnerError(error: unknown, fallbackCode: string, fallbackMessage: string) {
    if (error instanceof Error) {
        switch (error.message) {
            case "WINNER_NOT_FOUND":
                return { code: error.message, message: "Winner not found" };
            case "WINNER_INVALID_TRANSITION":
                return { code: error.message, message: "Invalid winner status transition" };
            case "WINNER_PLACEMENT_TAKEN":
                return { code: error.message, message: "That placement already has a winner." };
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

export async function createWinner(input: CreateWinnerInput, actorId: string): Promise<WinnerActionResult> {
    try {
        validateImage(input.imageUrl);
        const winner = await prisma.$transaction(async (tx) => {
            try {
                const created = await tx.winner.create({
                    data: {
                        placement: input.placement,
                        teamName: input.teamName,
                        projectName: input.projectName,
                        summary: input.summary,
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
                        details: { placement: created.placement, teamName: created.teamName },
                    },
                });
                return created;
            } catch (error) {
                if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
                    throw new Error("WINNER_PLACEMENT_TAKEN");
                }
                throw error;
            }
        });
        return { ok: true, data: mapWinnerToDTO(winner) };
    } catch (error) {
        return { ok: false, error: winnerError(error, "WINNER_CREATION_FAILED", "Failed to create winner.") };
    }
}

export async function updateWinner(input: UpdateWinnerInput, actorId: string): Promise<WinnerActionResult> {
    try {
        validateImage(input.imageUrl);
        const winner = await prisma.$transaction(async (tx) => {
            const current = await tx.winner.findUnique({ where: { id: input.winnerId } });
            if (!current) throw new Error("WINNER_NOT_FOUND");
            try {
                const updated = await tx.winner.update({
                    where: { id: input.winnerId },
                    data: {
                        ...(input.placement !== undefined ? { placement: input.placement } : {}),
                        ...(input.teamName !== undefined ? { teamName: input.teamName } : {}),
                        ...(input.projectName !== undefined ? { projectName: input.projectName } : {}),
                        ...(input.summary !== undefined ? { summary: input.summary } : {}),
                        ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl || null } : {}),
                    },
                });
                await tx.auditLog.create({
                    data: {
                        actorId,
                        action: "WINNER_UPDATED",
                        targetType: "Winner",
                        targetId: updated.id,
                        details: { placement: updated.placement, teamName: updated.teamName },
                    },
                });
                return updated;
            } catch (error) {
                if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
                    throw new Error("WINNER_PLACEMENT_TAKEN");
                }
                throw error;
            }
        });
        return { ok: true, data: mapWinnerToDTO(winner) };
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
                data: { status: "PUBLISHED", publishedAt: new Date() },
            });
            if (result.count === 0) throw await transitionError(tx, input.winnerId);
            const published = await tx.winner.findUniqueOrThrow({ where: { id: input.winnerId } });
            await tx.auditLog.create({
                data: { actorId, action: "WINNER_PUBLISHED", targetType: "Winner", targetId: published.id },
            });
            return published;
        });
        return { ok: true, data: mapWinnerToDTO(winner) };
    } catch (error) {
        return { ok: false, error: winnerError(error, "WINNER_PUBLISH_FAILED", "Failed to publish winner.") };
    }
}

export async function archiveWinner(input: WinnerIdInput, actorId: string): Promise<WinnerActionResult> {
    try {
        const winner = await prisma.$transaction(async (tx) => {
            const result = await tx.winner.updateMany({
                where: { id: input.winnerId, status: "PUBLISHED" },
                data: { status: "ARCHIVED" },
            });
            if (result.count === 0) throw await transitionError(tx, input.winnerId);
            const archived = await tx.winner.findUniqueOrThrow({ where: { id: input.winnerId } });
            await tx.auditLog.create({
                data: { actorId, action: "WINNER_ARCHIVED", targetType: "Winner", targetId: archived.id },
            });
            return archived;
        });
        return { ok: true, data: mapWinnerToDTO(winner) };
    } catch (error) {
        return { ok: false, error: winnerError(error, "WINNER_ARCHIVE_FAILED", "Failed to archive winner.") };
    }
}

export async function deleteWinner(input: WinnerIdInput, actorId: string): Promise<WinnerActionResult> {
    try {
        const winner = await prisma.$transaction(async (tx) => {
            const current = await tx.winner.findUnique({ where: { id: input.winnerId } });
            if (!current) throw new Error("WINNER_NOT_FOUND");
            if (current.status !== "DRAFT") throw new Error("WINNER_INVALID_TRANSITION");
            await tx.winner.delete({ where: { id: current.id } });
            await tx.auditLog.create({
                data: { actorId, action: "WINNER_DELETED", targetType: "Winner", targetId: current.id },
            });
            return current;
        });
        return { ok: true, data: mapWinnerToDTO(winner) };
    } catch (error) {
        return { ok: false, error: winnerError(error, "WINNER_DELETE_FAILED", "Failed to delete winner.") };
    }
}
