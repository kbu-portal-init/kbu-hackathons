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
        role: parsed.data.role || null,
        imageUrl: parsed.data.imageUrl || null,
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
