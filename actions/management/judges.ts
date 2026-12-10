"use server";

import { requireOrganizerOrAdmin } from "@/lib/auth/guards";
import type { ActionResult } from "@/lib/contracts/common";
import { ErrorCodes } from "@/lib/contracts/errors";
import { type JudgeDTO, judgeSchema } from "@/lib/contracts/judges";
import { toJudgeDTO } from "@/lib/mappers/judges";
import prisma from "@/lib/prisma";
import { toFieldErrors } from "@/lib/validation/zod";

export async function saveJudge(input: unknown, id?: string): Promise<ActionResult<JudgeDTO>> {
    await requireOrganizerOrAdmin();
    const parsed = judgeSchema.safeParse(input);
    if (!parsed.success)
        return {
            ok: false,
            error: {
                code: ErrorCodes.VALIDATION_ERROR,
                message: "Check the judge details",
                fieldErrors: toFieldErrors(parsed.error),
            },
        };
    const data = {
        name: parsed.data.name,
        position: parsed.data.position,
        organization: parsed.data.organization,
        imageUrl: parsed.data.imageUrl || null,
    };
    const judge = id
        ? await prisma.judge.update({ where: { id }, data })
        : await prisma.judge.create({
              data: {
                  ...data,
                  sortOrder:
                      ((
                          await prisma.judge.findFirst({
                              orderBy: [{ sortOrder: "desc" }, { createdAt: "desc" }],
                              select: { sortOrder: true },
                          })
                      )?.sortOrder ?? -1) + 1,
              },
          });
    return { ok: true, data: toJudgeDTO(judge) };
}

export async function deleteJudge(id: string): Promise<ActionResult<null>> {
    await requireOrganizerOrAdmin();
    try {
        await prisma.judge.delete({ where: { id } });
    } catch {
        return {
            ok: false,
            error: {
                code: ErrorCodes.DELETE_FAILED,
                message: "Unable to delete this judge. Please try again.",
            },
        };
    }
    return { ok: true, data: null };
}

export async function reorderJudges(ids: string[]): Promise<ActionResult<null>> {
    await requireOrganizerOrAdmin();
    await prisma.$transaction(
        ids.map((id, index) => prisma.judge.update({ where: { id }, data: { sortOrder: index } })),
    );
    return { ok: true, data: null };
}
