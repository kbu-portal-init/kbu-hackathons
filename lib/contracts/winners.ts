import { z } from "zod";
import type { ActionResult, ListActionResult, PageInput } from "@/lib/contracts/common";

export const WinnerStatusSchema = z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]);
export type WinnerStatus = z.infer<typeof WinnerStatusSchema>;

export const WinnerPlacementSchema = z.enum(["FIRST_RUNNER_UP", "WINNER", "SECOND_RUNNER_UP"]);
export type WinnerPlacement = z.infer<typeof WinnerPlacementSchema>;

export const WinnerShowPhaseSchema = z.enum(["IDLE", "OPEN", "REVEAL", "FINISHED"]);
export type WinnerShowPhase = z.infer<typeof WinnerShowPhaseSchema>;

export const WinnerShowPlacementSchema = z.object({ placement: WinnerPlacementSchema });
export type WinnerShowPlacementInput = z.infer<typeof WinnerShowPlacementSchema>;

const WinnerImageUrlSchema = z.url("Invalid image URL").optional().or(z.literal(""));
const WinnerSummarySchema = z.string().trim().max(2_000, "Summary must be at most 2000 characters long").nullish();
const WinnerSubmissionIdSchema = z.string().min(1, "A submitted team project is required");

export const CreateWinnerInputSchema = z.object({
    placement: WinnerPlacementSchema,
    submissionId: WinnerSubmissionIdSchema,
    summary: WinnerSummarySchema,
    imageUrl: WinnerImageUrlSchema,
});

export type CreateWinnerInput = z.output<typeof CreateWinnerInputSchema>;
export type CreateWinnerFormInput = z.input<typeof CreateWinnerInputSchema>;

export const winnerIdSchema = z.object({ winnerId: z.string().min(1, "Winner ID is required") });
export type WinnerIdInput = z.infer<typeof winnerIdSchema>;

export const updateWinnerSchema = winnerIdSchema.extend({
    placement: WinnerPlacementSchema.optional(),
    submissionId: WinnerSubmissionIdSchema.optional(),
    summary: WinnerSummarySchema,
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
    submissionId: string;
    teamId: string;
    teamName: string;
    projectName: string;
    summary: string | null;
    imageUrl: string | null;
    imageOverrideUrl: string | null;
    status: WinnerStatus;
    stageReadyAt: string | null;
    publishedAt: string | null;
    createdById: string;
    createdAt: string;
    updatedAt: string;
};

export type WinnerSubmissionOptionDTO = {
    id: string;
    teamName: string;
    projectName: string;
    teamImageUrl: string | null;
    status: "DRAFT" | "SUBMITTED" | "REOPENED";
    winnerId: string | null;
};

export type PublicWinnerDTO = Omit<
    WinnerDTO,
    "createdById" | "status" | "stageReadyAt" | "submissionId" | "teamId" | "imageOverrideUrl"
>;
export type PublicWinnersData = { revealAt: string | null; revealed: boolean; items: PublicWinnerDTO[] };
export type WinnerPodiumDTO = {
    readyCount: number;
    winners: Record<WinnerPlacement, PublicWinnerDTO> | null;
};
export type WinnerActionResult = ActionResult<WinnerDTO>;
export type WinnerListActionResult = ListActionResult<WinnerDTO>;
export type PublicWinnerListActionResult = ActionResult<PublicWinnersData>;
export type WinnerSubmissionOptionsActionResult = ActionResult<WinnerSubmissionOptionDTO[]>;

export type WinnerShowDTO = {
    id: string;
    phase: WinnerShowPhase;
    activePlacement: WinnerPlacement | null;
    revision: number;
    updatedAt: string;
};

export type WinnerShowEvent = Pick<WinnerShowDTO, "phase" | "activePlacement" | "revision">;
export type WinnerChangedEvent = { placements: WinnerPlacement[] };
export type WinnerShowRealtimeEvents = {
    "winner-show": { changed: z.ZodType<WinnerShowEvent> };
    winner: { changed: z.ZodType<WinnerChangedEvent> };
};
export type WinnerShowActionResult = ActionResult<WinnerShowDTO>;
