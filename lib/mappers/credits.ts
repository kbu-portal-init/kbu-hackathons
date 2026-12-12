import type { CreditCategoryDTO, CreditMemberDTO } from "@/lib/contracts/credits";

type CreditMemberRecord = {
    id: string;
    categoryId: string;
    name: string;
    role: string | null;
    imageUrl: string | null;
    sortOrder: number;
};

type CreditCategoryRecord = {
    id: string;
    name: string;
    sortOrder: number;
    members: CreditMemberRecord[];
};

export function toCreditMemberDTO(member: CreditMemberRecord): CreditMemberDTO {
    return {
        id: member.id,
        categoryId: member.categoryId,
        name: member.name,
        role: member.role,
        imageUrl: member.imageUrl,
        sortOrder: member.sortOrder,
    };
}

export function toCreditCategoryDTO(category: CreditCategoryRecord): CreditCategoryDTO {
    return {
        id: category.id,
        name: category.name,
        sortOrder: category.sortOrder,
        members: category.members.map(toCreditMemberDTO),
    };
}
