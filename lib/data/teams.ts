import "server-only";

import type { ListResult } from "@/lib/contracts/common";
import type {
    KickoffTeamProfileDTO,
    ListTeamsInput,
    TeamDetailDTO,
    TeamExportRow,
    TeamListItem,
    TeamProgramCounts,
    TeamStatusCounts,
} from "@/lib/contracts/teams";
import { toTeamDetail, toTeamListItem } from "@/lib/mappers/teams";
import prisma from "@/lib/prisma";
import { formatProgram, formatRole } from "@/lib/util";

const teamListInclude = {
    user: { select: { banned: true, banReason: true, banExpires: true } },
    members: { select: { id: true } },
    submission: { select: { id: true } },
    registration: { select: { status: true } },
} as const;

function teamWhere(input: Pick<ListTeamsInput, "status" | "program">, now = new Date()) {
    const statusWhere =
        input.status === "ARCHIVED"
            ? { archivedAt: { not: null } }
            : input.status === "BANNED"
              ? {
                    archivedAt: null,
                    user: { banned: true, OR: [{ banExpires: null }, { banExpires: { gt: now } }] },
                }
              : input.status === "ACTIVE"
                ? {
                      archivedAt: null,
                      user: { OR: [{ banned: false }, { banned: true, banExpires: { lte: now } }] },
                  }
                : {};
    return {
        registration: { status: "APPROVED" as const },
        ...statusWhere,
        ...(input.program ? { program: input.program } : {}),
    };
}

export async function getApprovedKickoffTeamProfiles(): Promise<KickoffTeamProfileDTO[]> {
    return prisma.team.findMany({
        where: { registration: { status: "APPROVED" }, archivedAt: null },
        select: { id: true, displayName: true, imageUrl: true },
        orderBy: [{ displayName: "asc" }, { createdAt: "asc" }],
    });
}

export async function listTeams(input: ListTeamsInput): Promise<ListResult<TeamListItem>> {
    const page = input.page ?? 1;
    const pageSize = input.pageSize ?? 20;
    const where = teamWhere(input);

    const [total, records] = await Promise.all([
        prisma.team.count({ where }),
        prisma.team.findMany({
            where,
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * pageSize,
            take: pageSize,
            include: teamListInclude,
        }),
    ]);

    return {
        items: records.map(toTeamListItem),
        meta: { total, page, pageSize, hasNextPage: page * pageSize < total },
    };
}

export async function getTeamProgramCounts(input: Pick<ListTeamsInput, "status">): Promise<TeamProgramCounts> {
    const baseWhere = teamWhere({ status: input.status });
    const [total, thaiProgram, internationalProgram] = await Promise.all([
        prisma.team.count({ where: baseWhere }),
        prisma.team.count({ where: { ...baseWhere, program: "THAI_PROGRAM" } }),
        prisma.team.count({ where: { ...baseWhere, program: "INTERNATIONAL_PROGRAM" } }),
    ]);
    return { total, thaiProgram, internationalProgram };
}

export async function getTeamStatusCounts(input: Pick<ListTeamsInput, "program">): Promise<TeamStatusCounts> {
    const now = new Date();
    const baseWhere = {
        registration: { status: "APPROVED" as const },
        ...(input.program ? { program: input.program } : {}),
    };
    const [all, banned] = await Promise.all([
        prisma.team.count({ where: baseWhere }),
        prisma.team.count({
            where: {
                ...baseWhere,
                user: { banned: true, OR: [{ banExpires: null }, { banExpires: { gt: now } }] },
            },
        }),
    ]);
    return { all, active: all - banned, banned };
}

function teamStatus(record: {
    archivedAt: Date | null;
    user: { banned: boolean; banExpires: Date | null } | null;
}): string {
    if (record.archivedAt) return "ARCHIVED";
    const banned = Boolean(record.user?.banned && (!record.user.banExpires || record.user.banExpires > new Date()));
    return banned ? "BANNED" : "ACTIVE";
}

export async function listTeamsForExport(input: Pick<ListTeamsInput, "status" | "program">): Promise<TeamExportRow[]> {
    const where = teamWhere(input);
    const rows: TeamExportRow[] = [];
    let cursor: string | undefined;

    while (true) {
        const batch = await prisma.team.findMany({
            where,
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: 500,
            ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
            select: {
                id: true,
                displayName: true,
                loginName: true,
                program: true,
                createdAt: true,
                archivedAt: true,
                user: { select: { banned: true, banExpires: true } },
                members: {
                    select: { name: true, role: true, studentEmail: true, studentEmailVerifiedAt: true },
                    orderBy: { createdAt: "asc" },
                },
                submission: { select: { title: true, status: true, submittedAt: true } },
            },
        });

        if (batch.length === 0) break;

        for (const team of batch) {
            const status = teamStatus(team);
            const base = {
                teamId: team.id,
                teamName: team.displayName,
                loginName: team.loginName,
                program: formatProgram(team.program),
                status,
                memberCount: team.members.length,
                submissionStatus: team.submission?.status ?? "NONE",
                submissionTitle: team.submission?.title ?? "",
                submittedAt: team.submission?.submittedAt ?? null,
                createdAt: team.createdAt,
            };

            if (team.members.length === 0) {
                rows.push({
                    ...base,
                    memberName: "",
                    memberRole: "",
                    memberEmail: "",
                    emailVerified: "",
                    isLeader: "",
                    memberVerifiedAt: null,
                });
                continue;
            }

            for (const member of team.members) {
                rows.push({
                    ...base,
                    memberName: member.name,
                    memberRole: formatRole(member.role),
                    memberEmail: member.studentEmail,
                    emailVerified: member.studentEmailVerifiedAt ? "Yes" : "No",
                    isLeader: member.role === "LEADER" ? "Yes" : "No",
                    memberVerifiedAt: member.studentEmailVerifiedAt,
                });
            }
        }

        cursor = batch[batch.length - 1]?.id;
    }

    return rows;
}

export async function getTeamDetail(teamId: string): Promise<TeamDetailDTO | null> {
    const record = await prisma.team.findFirst({
        where: { id: teamId, registration: { status: "APPROVED" } },
        include: {
            user: { select: { banned: true, banReason: true, banExpires: true } },
            members: {
                select: {
                    id: true,
                    name: true,
                    studentEmail: true,
                    role: true,
                    imageUrl: true,
                    studentEmailVerifiedAt: true,
                },
                orderBy: { createdAt: "asc" },
            },
            submission: true,
            registration: {
                include: {
                    reviews: {
                        orderBy: { createdAt: "desc" },
                        select: { id: true, decision: true, reason: true, createdAt: true },
                    },
                },
            },
        },
    });

    return record ? toTeamDetail(record) : null;
}
