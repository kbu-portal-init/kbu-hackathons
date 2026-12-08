import type { PitchSessionDTO, PitchTeamDTO } from "@/lib/contracts/pitch-day";

type PitchRecord = {
    id: string;
    position: number;
    team: {
        id: string;
        displayName: string;
        imageUrl: string | null;
        members: { id: string; name: string; imageUrl: string | null }[];
        submission: {
            title: string;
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
        } | null;
    };
};

export function toPitchTeamDTO(record: PitchRecord): PitchTeamDTO | null {
    if (!record.team.submission) return null;
    const submission = record.team.submission;
    return {
        id: record.team.id,
        position: record.position,
        displayName: record.team.displayName,
        imageUrl: record.team.imageUrl,
        projectTitle: submission.title,
        members: record.team.members,
        submission: {
            summary: submission.summary,
            problem: submission.problem,
            targetUsers: submission.targetUsers,
            solution: submission.solution,
            technologyStack: submission.technologyStack,
            repositoryUrl: submission.repositoryUrl,
            demoUrl: submission.demoUrl,
            presentationUrl: submission.presentationUrl,
            demoVideoUrl: submission.demoVideoUrl,
            additionalNotes: submission.additionalNotes,
        },
    };
}

export function toPitchSessionDTO(
    record: { id: string; name: string; entries: PitchRecord[] },
    eligibleCount: number,
    missingSubmissionCount: number,
): PitchSessionDTO {
    return {
        id: record.id,
        name: record.name,
        teams: record.entries.flatMap((entry) => {
            const team = toPitchTeamDTO(entry);
            return team ? [team] : [];
        }),
        eligibleCount,
        missingSubmissionCount,
    };
}
