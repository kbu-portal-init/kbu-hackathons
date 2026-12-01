import "server-only";

import type { ListResult } from "@/lib/contracts/common";
import type {
    EducationProgram,
    ListRegistrationsInput,
    RegistrationDetailDTO,
    RegistrationExportRow,
    RegistrationListItem,
    RegistrationProgramCounts,
    RegistrationStatusCounts,
} from "@/lib/contracts/registration";
import { toRegistrationDetail, toRegistrationListItem } from "@/lib/mappers/registrations";
import prisma from "@/lib/prisma";
import { formatProgram, formatRole } from "@/lib/util";

export async function listRegistrations(input: ListRegistrationsInput): Promise<ListResult<RegistrationListItem>> {
    const page = input.page ?? 1;
    const pageSize = input.pageSize ?? 20;
    const where = {
        ...(input.status ? { status: input.status } : {}),
        ...(input.program ? { team: { is: { program: input.program } } } : {}),
    };

    const [total, records] = await Promise.all([
        prisma.registration.count({ where }),
        prisma.registration.findMany({
            where,
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * pageSize,
            take: pageSize,
            include: {
                team: {
                    select: {
                        displayName: true,
                        loginName: true,
                        program: true,
                        members: {
                            select: { id: true, name: true, role: true, studentEmail: true },
                        },
                    },
                },
                reviews: {
                    orderBy: { createdAt: "desc" },
                    take: 1,
                    select: { decision: true },
                },
            },
        }),
    ]);

    const items = records.map((r) => {
        const leader = r.team.members.find((m) => m.role === "LEADER") ?? r.team.members[0];
        return toRegistrationListItem({
            id: r.id,
            status: r.status,
            submittedAt: r.submittedAt,
            createdAt: r.createdAt,
            teamDisplayName: r.team.displayName,
            teamLoginName: r.team.loginName,
            program: r.team.program,
            memberCount: r.team.members.length,
            leaderName: leader?.name ?? "",
            leaderEmail: leader?.studentEmail ?? "",
        });
    });

    return { items, meta: { total, page, pageSize, hasNextPage: page * pageSize < total } };
}

export async function getRegistrationDetail(registrationId: string): Promise<RegistrationDetailDTO | null> {
    const record = await prisma.registration.findUnique({
        where: { id: registrationId },
        include: {
            team: {
                select: {
                    displayName: true,
                    loginName: true,
                    program: true,
                    members: {
                        select: { id: true, name: true, role: true, studentEmail: true, studentEmailVerifiedAt: true },
                        orderBy: { createdAt: "asc" },
                    },
                },
            },
            reviews: {
                orderBy: { createdAt: "desc" },
                select: { id: true, decision: true, reason: true, createdAt: true },
            },
        },
    });

    if (!record) return null;

    const leader = record.team.members.find((m) => m.role === "LEADER") ?? record.team.members[0];

    return toRegistrationDetail({
        id: record.id,
        status: record.status,
        applicationNotes: record.applicationNotes,
        submittedAt: record.submittedAt,
        withdrawnAt: record.withdrawnAt,
        createdAt: record.createdAt,
        updatedAt: record.updatedAt,
        teamDisplayName: record.team.displayName,
        teamLoginName: record.team.loginName,
        program: record.team.program,
        memberCount: record.team.members.length,
        leaderName: leader?.name ?? "",
        leaderEmail: leader?.studentEmail ?? "",
        members: record.team.members.map((m) => ({
            id: m.id,
            name: m.name,
            role: m.role,
            email: m.studentEmail,
            verifiedAt: m.studentEmailVerifiedAt,
        })),
        reviews: record.reviews.map((rv) => ({
            id: rv.id,
            decision: rv.decision,
            reason: rv.reason,
            createdAt: rv.createdAt,
        })),
    });
}

export async function countApprovedTeams(program: EducationProgram): Promise<number> {
    return prisma.registration.count({
        where: { status: "APPROVED", team: { is: { program } } },
    });
}

export async function getRegistrationProgramCounts(
    input: Pick<ListRegistrationsInput, "status">,
): Promise<RegistrationProgramCounts> {
    const statusWhere = input.status ? { status: input.status } : {};
    const [total, thaiProgram, internationalProgram] = await Promise.all([
        prisma.registration.count({ where: statusWhere }),
        prisma.registration.count({ where: { ...statusWhere, team: { is: { program: "THAI_PROGRAM" } } } }),
        prisma.registration.count({
            where: { ...statusWhere, team: { is: { program: "INTERNATIONAL_PROGRAM" } } },
        }),
    ]);
    return { total, thaiProgram, internationalProgram };
}

export async function getRegistrationStatusCounts(
    input: Pick<ListRegistrationsInput, "program">,
): Promise<RegistrationStatusCounts> {
    const where = input.program ? { team: { is: { program: input.program } } } : {};
    const rows = await prisma.registration.groupBy({ by: ["status"], where, _count: { _all: true } });
    const counts = { all: 0, pending: 0, approved: 0, rejected: 0, withdrawn: 0 };
    for (const row of rows) {
        const n = row._count._all;
        counts.all += n;
        if (row.status === "PENDING") counts.pending = n;
        if (row.status === "APPROVED") counts.approved = n;
        if (row.status === "REJECTED") counts.rejected = n;
        if (row.status === "WITHDRAWN") counts.withdrawn = n;
    }
    return counts;
}

export async function listRegistrationsForExport(
    input: Pick<ListRegistrationsInput, "status" | "program">,
): Promise<RegistrationExportRow[]> {
    const where = {
        ...(input.status ? { status: input.status } : {}),
        ...(input.program ? { team: { is: { program: input.program } } } : {}),
    };
    const rows: RegistrationExportRow[] = [];
    let cursor: string | undefined;

    while (true) {
        const batch = await prisma.registration.findMany({
            where,
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: 500,
            ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
            select: {
                id: true,
                status: true,
                submittedAt: true,
                createdAt: true,
                applicationNotes: true,
                team: {
                    select: {
                        displayName: true,
                        loginName: true,
                        program: true,
                        members: {
                            select: {
                                name: true,
                                role: true,
                                studentEmail: true,
                                studentEmailVerifiedAt: true,
                            },
                            orderBy: { createdAt: "asc" },
                        },
                    },
                },
                reviews: {
                    orderBy: { createdAt: "desc" },
                    take: 1,
                    select: { decision: true, reason: true },
                },
            },
        });

        if (batch.length === 0) break;

        for (const registration of batch) {
            const base = {
                registrationId: registration.id,
                teamName: registration.team.displayName,
                loginName: registration.team.loginName,
                program: formatProgram(registration.team.program),
                status: registration.status,
                submittedAt: registration.submittedAt ?? null,
                createdAt: registration.createdAt ?? null,
                applicationNotes: registration.applicationNotes ?? "",
                latestReviewDecision: registration.reviews[0]?.decision ?? "",
                latestReviewReason: registration.reviews[0]?.reason ?? "",
            };

            if (registration.team.members.length === 0) {
                rows.push({
                    ...base,
                    memberName: "",
                    memberRole: "",
                    memberEmail: "",
                    emailVerified: "",
                    verifiedAt: null,
                    isLeader: "",
                });
                continue;
            }

            for (const member of registration.team.members) {
                rows.push({
                    ...base,
                    memberName: member.name,
                    memberRole: formatRole(member.role),
                    memberEmail: member.studentEmail,
                    emailVerified: member.studentEmailVerifiedAt ? "Yes" : "No",
                    verifiedAt: member.studentEmailVerifiedAt ?? null,
                    isLeader: member.role === "LEADER" ? "Yes" : "No",
                });
            }
        }

        cursor = batch[batch.length - 1]?.id;
        if (batch.length < 500) break;
    }

    return rows;
}

export async function getRegistrationWithTeam(registrationId: string) {
    return prisma.registration.findUnique({
        where: { id: registrationId },
        include: {
            team: {
                include: {
                    members: { orderBy: { createdAt: "asc" } },
                },
            },
        },
    });
}

export async function getRegistrationByTeamId(teamId: string) {
    return prisma.registration.findFirst({
        where: { teamId },
        include: {
            team: {
                include: {
                    members: { orderBy: { createdAt: "asc" } },
                },
            },
        },
    });
}
