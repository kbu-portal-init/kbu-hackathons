"use server";

import { revalidatePath } from "next/cache";
import { requireOrganizerOrAdmin } from "@/lib/auth/guards";
import type { ActionResult } from "@/lib/contracts/common";
import {
    type CreditCategoryDTO,
    type CreditMemberDTO,
    creditCategorySchema,
    creditMemberSchema,
} from "@/lib/contracts/credits";
import { ErrorCodes } from "@/lib/contracts/errors";
import { toCreditCategoryDTO, toCreditMemberDTO } from "@/lib/mappers/credits";
import prisma from "@/lib/prisma";
import { toFieldErrors } from "@/lib/validation/zod";

function revalidateCredits() {
    revalidatePath("/panel/credits");
    revalidatePath("/credits");
}

export async function saveCreditCategory(input: unknown, id?: string): Promise<ActionResult<CreditCategoryDTO>> {
    await requireOrganizerOrAdmin();
    const parsed = creditCategorySchema.safeParse(input);
    if (!parsed.success)
        return {
            ok: false,
            error: {
                code: ErrorCodes.VALIDATION_ERROR,
                message: "Check the category details",
                fieldErrors: toFieldErrors(parsed.error),
            },
        };

    const data = { name: parsed.data.name };
    const category = id
        ? await prisma.creditCategory.update({
              where: { id },
              data,
              include: { members: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] } },
          })
        : await prisma.creditCategory.create({
              data: {
                  ...data,
                  sortOrder:
                      ((
                          await prisma.creditCategory.findFirst({
                              orderBy: [{ sortOrder: "desc" }, { createdAt: "desc" }],
                              select: { sortOrder: true },
                          })
                      )?.sortOrder ?? -1) + 1,
              },
              include: { members: true },
          });

    revalidateCredits();
    return { ok: true, data: toCreditCategoryDTO(category) };
}

export async function deleteCreditCategory(id: string): Promise<ActionResult<null>> {
    await requireOrganizerOrAdmin();
    try {
        await prisma.creditCategory.delete({ where: { id } });
    } catch {
        return { ok: false, error: { code: ErrorCodes.DELETE_FAILED, message: "Unable to delete this category." } };
    }
    revalidateCredits();
    return { ok: true, data: null };
}

export async function saveCreditMember(input: unknown, id?: string): Promise<ActionResult<CreditMemberDTO>> {
    await requireOrganizerOrAdmin();
    const parsed = creditMemberSchema.safeParse(input);
    if (!parsed.success)
        return {
            ok: false,
            error: {
                code: ErrorCodes.VALIDATION_ERROR,
                message: "Check the member details",
                fieldErrors: toFieldErrors(parsed.error),
            },
        };

    const data = {
        categoryId: parsed.data.categoryId,
        name: parsed.data.name,
    };

    const member = id
        ? await prisma.creditMember.update({ where: { id }, data })
        : await prisma.creditMember.create({
              data: {
                  ...data,
                  sortOrder:
                      ((
                          await prisma.creditMember.findFirst({
                              where: { categoryId: data.categoryId },
                              orderBy: [{ sortOrder: "desc" }, { createdAt: "desc" }],
                              select: { sortOrder: true },
                          })
                      )?.sortOrder ?? -1) + 1,
              },
          });

    revalidateCredits();
    return { ok: true, data: toCreditMemberDTO(member) };
}

export async function deleteCreditMember(id: string): Promise<ActionResult<null>> {
    await requireOrganizerOrAdmin();
    try {
        await prisma.creditMember.delete({ where: { id } });
    } catch {
        return { ok: false, error: { code: ErrorCodes.DELETE_FAILED, message: "Unable to delete this member." } };
    }
    revalidateCredits();
    return { ok: true, data: null };
}

const PARTICIPANT_CATEGORY_ID = "credit-category-participant-team-members";
const PARTICIPANT_CATEGORY_NAME = "Participant Team Members";

export async function importParticipantTeamMembers(): Promise<ActionResult<{ members: number }>> {
    await requireOrganizerOrAdmin();

    const teamMembers = await prisma.teamMember.findMany({
        where: {
            team: {
                archivedAt: null,
                registration: { status: "APPROVED" },
            },
        },
        select: { id: true, name: true },
        orderBy: [{ team: { createdAt: "asc" } }, { createdAt: "asc" }],
    });

    const count = await prisma.$transaction(async (tx) => {
        const category = await tx.creditCategory.upsert({
            where: { id: PARTICIPANT_CATEGORY_ID },
            create: { id: PARTICIPANT_CATEGORY_ID, name: PARTICIPANT_CATEGORY_NAME, sortOrder: 99 },
            update: { name: PARTICIPANT_CATEGORY_NAME },
        });

        const keepIds: string[] = [];
        for (const [index, member] of teamMembers.entries()) {
            const id = `credit-participant-${member.id}`;
            keepIds.push(id);
            await tx.creditMember.upsert({
                where: { id },
                create: { id, categoryId: category.id, name: member.name, sortOrder: index },
                update: { categoryId: category.id, name: member.name, sortOrder: index },
            });
        }

        await tx.creditMember.deleteMany({ where: { categoryId: category.id, id: { notIn: keepIds } } });
        return tx.creditMember.count({ where: { categoryId: category.id } });
    });

    revalidateCredits();
    return { ok: true, data: { members: count } };
}

const JUDGE_CATEGORY_ID = "credit-category-judges";
const JUDGE_CATEGORY_NAME = "Judges";

export async function importJudgesToCredits(): Promise<ActionResult<{ members: number }>> {
    await requireOrganizerOrAdmin();

    const judges = await prisma.judge.findMany({
        select: { id: true, name: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });

    const count = await prisma.$transaction(async (tx) => {
        const category = await tx.creditCategory.upsert({
            where: { id: JUDGE_CATEGORY_ID },
            create: { id: JUDGE_CATEGORY_ID, name: JUDGE_CATEGORY_NAME, sortOrder: 1 },
            update: { name: JUDGE_CATEGORY_NAME },
        });

        const keepIds: string[] = [];
        for (const [index, judge] of judges.entries()) {
            const id = `credit-judge-${judge.id}`;
            keepIds.push(id);
            await tx.creditMember.upsert({
                where: { id },
                create: { id, categoryId: category.id, name: judge.name, sortOrder: index },
                update: { categoryId: category.id, name: judge.name, sortOrder: index },
            });
        }

        await tx.creditMember.deleteMany({ where: { categoryId: category.id, id: { notIn: keepIds } } });
        return tx.creditMember.count({ where: { categoryId: category.id } });
    });

    revalidateCredits();
    return { ok: true, data: { members: count } };
}
