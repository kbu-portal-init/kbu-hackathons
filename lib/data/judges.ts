import "server-only";

import type { JudgeDTO, PresentationTeamDTO } from "@/lib/contracts/judges";
import { toJudgeDTO } from "@/lib/mappers/judges";
import prisma from "@/lib/prisma";

export async function listJudges(): Promise<JudgeDTO[]> {
    const judges = await prisma.judge.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
    return judges.map(toJudgeDTO);
}

export async function listPresentationTeams(): Promise<PresentationTeamDTO[]> {
    const orderedTeamIds = await prisma.$queryRaw<{ id: string }[]>`
        SELECT t.id
        FROM "team" AS t
        INNER JOIN "registration" AS r ON r."teamId" = t.id
        LEFT JOIN "registration_review" AS rr
            ON rr."registrationId" = r.id
            AND rr.decision = 'APPROVED'
        WHERE t."archivedAt" IS NULL
          AND r.status = 'APPROVED'
        GROUP BY t.id
        ORDER BY MIN(rr."createdAt") ASC NULLS LAST, t.id ASC
    `;
    const teams = await prisma.team.findMany({
        where: { id: { in: orderedTeamIds.map(({ id }) => id) } },
        select: {
            id: true,
            displayName: true,
            imageUrl: true,
            teamImageUrl: true,
            members: { orderBy: { createdAt: "asc" }, select: { id: true, name: true, role: true, imageUrl: true } },
        },
    });
    const position = new Map(orderedTeamIds.map(({ id }, index) => [id, index]));
    teams.sort(
        (a, b) => (position.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (position.get(b.id) ?? Number.MAX_SAFE_INTEGER),
    );
    return teams.map((team) => ({
        id: team.id,
        name: team.displayName,
        imageUrl: team.imageUrl,
        teamImageUrl: team.teamImageUrl,
        members: team.members.map((member) => ({
            ...member,
            role: member.role
                .replaceAll("_", " ")
                .toLowerCase()
                .replace(/\b\w/g, (letter) => letter.toUpperCase()),
        })),
    }));
}
