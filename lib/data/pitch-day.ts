import "server-only";

import type { PitchSessionDTO } from "@/lib/contracts/pitch-day";
import { toPitchSessionDTO } from "@/lib/mappers/pitch-day";
import prisma from "@/lib/prisma";

const eligibleWhere = {
    registration: { status: "APPROVED" as const },
    archivedAt: null,
    submission: { status: "SUBMITTED" as const },
};
const sessionInclude = {
    entries: {
        orderBy: { position: "asc" as const },
        include: {
            team: {
                include: {
                    members: {
                        select: { id: true, name: true, imageUrl: true },
                        orderBy: { createdAt: "asc" as const },
                    },
                    submission: {
                        select: {
                            title: true,
                            summary: true,
                            problem: true,
                            targetUsers: true,
                            solution: true,
                            technologyStack: true,
                            repositoryUrl: true,
                            demoUrl: true,
                            presentationUrl: true,
                            demoVideoUrl: true,
                            additionalNotes: true,
                        },
                    },
                },
            },
        },
    },
} as const;

export async function getPitchSession(): Promise<PitchSessionDTO> {
    const [session, eligibleCount, submissionCount] = await Promise.all([
        prisma.pitchSession.findFirst({ orderBy: { createdAt: "asc" }, include: sessionInclude }),
        prisma.team.count({ where: { registration: { status: "APPROVED" }, archivedAt: null } }),
        prisma.team.count({ where: eligibleWhere }),
    ]);
    const missingSubmissionCount = eligibleCount - submissionCount;
    return session
        ? toPitchSessionDTO(session, eligibleCount, missingSubmissionCount)
        : { id: "", name: "Pitch Day 2", teams: [], eligibleCount, missingSubmissionCount };
}
