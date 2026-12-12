import "server-only";

import type { CreditCategoryDTO } from "@/lib/contracts/credits";
import { toCreditCategoryDTO } from "@/lib/mappers/credits";
import prisma from "@/lib/prisma";

export async function listCreditCategories(): Promise<CreditCategoryDTO[]> {
    const categories = await prisma.creditCategory.findMany({
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        include: { members: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] } },
    });
    return categories.map(toCreditCategoryDTO);
}
