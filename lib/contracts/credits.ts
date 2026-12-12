import { z } from "zod";

export const creditCategorySchema = z.object({
    name: z.string().trim().min(1, "Category name is required").max(120),
});

export type CreditCategoryInput = z.infer<typeof creditCategorySchema>;

export const creditMemberSchema = z.object({
    categoryId: z.string().min(1, "Category is required"),
    name: z.string().trim().min(1, "Name is required").max(120),
});

export type CreditMemberInput = z.infer<typeof creditMemberSchema>;

export type CreditMemberDTO = {
    id: string;
    categoryId: string;
    name: string;
    sortOrder: number;
};

export type CreditCategoryDTO = {
    id: string;
    name: string;
    sortOrder: number;
    members: CreditMemberDTO[];
};
