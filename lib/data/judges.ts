import "server-only";

import type { JudgeDTO, PresentationTeamDTO } from "@/lib/contracts/judges";
import { toJudgeDTO } from "@/lib/mappers/judges";
import prisma from "@/lib/prisma";

export async function listJudges(): Promise<JudgeDTO[]> {
    const judges = await prisma.judge.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
    return judges.map(toJudgeDTO);
}

export async function listPresentationTeams(): Promise<PresentationTeamDTO[]> {
    const teams = await prisma.team.findMany({
        where: { archivedAt: null, registration: { status: "APPROVED" } },
        orderBy: { displayName: "asc" },
        select: {
            id: true,
            displayName: true,
            imageUrl: true,
            members: { orderBy: { createdAt: "asc" }, select: { id: true, name: true, role: true, imageUrl: true } },
        },
    });
    return teams.map((team) => ({
        id: team.id,
        name: team.displayName,
        imageUrl: team.imageUrl,
        members: team.members.map((member) => ({
            ...member,
            role: member.role
                .replaceAll("_", " ")
                .toLowerCase()
                .replace(/\b\w/g, (letter) => letter.toUpperCase()),
        })),
    }));
}
