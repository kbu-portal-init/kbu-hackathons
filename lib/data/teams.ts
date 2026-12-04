import "server-only";

import type { ListResult } from "@/lib/contracts/common";
import type {
    KickoffTeamProfileDTO,
    ListTeamsInput,
    TeamDetailDTO,
    TeamListItem,
    TeamProgramCounts,
    TeamStatusCounts,
} from "@/lib/contracts/teams";
import { toTeamDetail, toTeamListItem } from "@/lib/mappers/teams";
import prisma from "@/lib/prisma";

const teamListInclude = {
    user: { select: { banned: true, banReason: true, banExpires: true } },
    members: { select: { id: true } },
    submission: { select: { id: true } },
    registration: { select: { status: true } },
} as const;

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
    const now = new Date();
    const where = {
        registration: { status: "APPROVED" as const },
        ...(input.status === "ARCHIVED"
            ? { archivedAt: { not: null } }
            : input.status === "BANNED"
              ? {
                    archivedAt: null,
                    user: {
                        banned: true,
                        OR: [{ banExpires: null }, { banExpires: { gt: now } }],
                    },
                }
              : input.status === "ACTIVE"
                ? {
                      archivedAt: null,
                      user: {
                          OR: [{ banned: false }, { banned: true, banExpires: { lte: now } }],
                      },
                  }
                : {}),
        ...(input.status === "BANNED"
            ? { user: { banned: true, OR: [{ banExpires: null }, { banExpires: { gt: now } }] } }
            : input.status === "ACTIVE"
              ? { user: { OR: [{ banned: false }, { banned: true, banExpires: { lte: now } }] } }
              : {}),
        ...(input.program ? { program: input.program } : {}),
    };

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
    const now = new Date();
    const statusWhere =
        input.status === "BANNED"
            ? { user: { banned: true, OR: [{ banExpires: null }, { banExpires: { gt: now } }] } }
            : input.status === "ACTIVE"
              ? { user: { OR: [{ banned: false }, { banned: true, banExpires: { lte: now } }] } }
              : {};
    const baseWhere = { registration: { status: "APPROVED" as const }, ...statusWhere };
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
