import { z } from "zod";

export const judgeSchema = z.object({
    name: z.string().trim().min(1, "Name is required").max(120),
    position: z.string().trim().min(1, "Position is required").max(120),
    organization: z.string().trim().min(1, "Company or institution is required").max(160),
    imageUrl: z.union([z.literal(""), z.url()]).optional(),
});

export type JudgeInput = z.infer<typeof judgeSchema>;

export type JudgeDTO = Omit<JudgeInput, "imageUrl"> & { id: string; sortOrder: number; imageUrl: string | null };

export type PresentationTeamDTO = {
    id: string;
    name: string;
    imageUrl: string | null;
    teamImageUrl: string | null;
    members: { id: string; name: string; role: string; imageUrl: string | null }[];
};
