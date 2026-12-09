import { z } from "zod";
import type { ActionResult, ListActionResult, PageInput } from "@/lib/contracts/common";

export const WinnerStatusSchema = z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]);
export type WinnerStatus = z.infer<typeof WinnerStatusSchema>;

export const WinnerPlacementSchema = z.enum(["FIRST_RUNNER_UP", "WINNER", "SECOND_RUNNER_UP"]);
export type WinnerPlacement = z.infer<typeof WinnerPlacementSchema>;

const WinnerTextSchema = (label: string, max: number) =>
    z.string().trim().min(1, `${label} is required`).max(max, `${label} must be at most ${max} characters long`);

const WinnerImageUrlSchema = z.url("Invalid image URL").optional().or(z.literal(""));

export const CreateWinnerInputSchema = z.object({
    placement: WinnerPlacementSchema,
    teamName: WinnerTextSchema("Team name", 120),
    projectName: WinnerTextSchema("Project name", 160),
    summary: WinnerTextSchema("Summary", 2_000),
    imageUrl: WinnerImageUrlSchema,
});

export type CreateWinnerInput = z.output<typeof CreateWinnerInputSchema>;
export type CreateWinnerFormInput = z.input<typeof CreateWinnerInputSchema>;

export const winnerIdSchema = z.object({ winnerId: z.string().min(1, "Winner ID is required") });
export type WinnerIdInput = z.infer<typeof winnerIdSchema>;

export const updateWinnerSchema = winnerIdSchema.extend({
    placement: WinnerPlacementSchema.optional(),
    teamName: WinnerTextSchema("Team name", 120).optional(),
    projectName: WinnerTextSchema("Project name", 160).optional(),
    summary: WinnerTextSchema("Summary", 2_000).optional(),
    imageUrl: WinnerImageUrlSchema,
});

export type UpdateWinnerInput = z.infer<typeof updateWinnerSchema>;

export const ListWinnerSchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
    status: WinnerStatusSchema.optional(),
});

export type ListWinnerInput = z.infer<typeof ListWinnerSchema> & PageInput;

export type WinnerDTO = {
    id: string;
    placement: WinnerPlacement;
    teamName: string;
    projectName: string;
    summary: string;
    imageUrl: string | null;
    status: WinnerStatus;
    publishedAt: string | null;
    createdById: string;
    createdAt: string;
    updatedAt: string;
};

export type PublicWinnerDTO = Omit<WinnerDTO, "createdById" | "status">;
export type PublicWinnersData = { revealAt: string | null; items: PublicWinnerDTO[] };
export type WinnerActionResult = ActionResult<WinnerDTO>;
export type WinnerListActionResult = ListActionResult<WinnerDTO>;
export type PublicWinnerListActionResult = ActionResult<PublicWinnersData>;
