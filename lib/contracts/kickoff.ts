import { z } from "zod";

const kickoffDateSchema = z.preprocess(
    (value) => (typeof value === "string" || value instanceof Date ? value : undefined),
    z.coerce.date(),
);

export const updateKickoffSchema = z.object({
    revealAt: kickoffDateSchema,
    headline: z.string().trim().min(1, "Headline is required"),
    subtitle: z.preprocess((value) => (value === "" ? undefined : value), z.string().trim().optional()),
    detail: z.preprocess((value) => (value === "" ? undefined : value), z.string().trim().optional()),
});

export type UpdateKickoffInput = z.infer<typeof updateKickoffSchema>;
export type UpdateKickoffData = { id: 1 };

export type KickoffConfigDTO = {
    id: 1;
    revealAt: string;
    headline: string;
    subtitle: string | null;
    detail: string | null;
    createdAt: string;
    updatedAt: string;
};

export type KickoffStageContent = {
    headline: string;
    subtitle: string | null;
    detail: string | null;
};

/** Public stage payload: content is null until revealAt has passed. */
export type KickoffStageDTO = {
    revealAt: string;
    revealed: boolean;
    content: KickoffStageContent | null;
};
