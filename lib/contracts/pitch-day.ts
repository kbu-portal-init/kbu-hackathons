import { z } from "zod";

export const reorderPitchTeamsSchema = z.object({
    sessionId: z.string().min(1),
    teamIds: z.array(z.string().min(1)).min(1),
});

export type ReorderPitchTeamsInput = z.infer<typeof reorderPitchTeamsSchema>;

export type PitchTeamDTO = {
    id: string;
    position: number;
    displayName: string;
    imageUrl: string | null;
    projectTitle: string;
    members: { id: string; name: string; imageUrl: string | null }[];
    submission: {
        summary: string;
        problem: string;
        targetUsers: string;
        solution: string;
        technologyStack: string;
        repositoryUrl: string;
        demoUrl: string | null;
        presentationUrl: string | null;
        demoVideoUrl: string | null;
        additionalNotes: string | null;
    };
};

export type PitchSessionDTO = {
    id: string;
    name: string;
    teams: PitchTeamDTO[];
    eligibleCount: number;
    missingSubmissionCount: number;
};
