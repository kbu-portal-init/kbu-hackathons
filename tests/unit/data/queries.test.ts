import assert from "node:assert/strict";
import { before, describe, it, mock } from "node:test";

let prisma: typeof import("@/lib/prisma").default;
let teams: typeof import("@/lib/data/teams");
let registrations: typeof import("@/lib/data/registrations");
let announcements: typeof import("@/lib/data/announcements");

before(async () => {
    const serverOnlyPath = require.resolve("server-only");
    require.cache[serverOnlyPath] = { exports: {} } as NodeJS.Module;
    ({ default: prisma } = await import("@/lib/prisma"));
    teams = await import("@/lib/data/teams");
    registrations = await import("@/lib/data/registrations");
    announcements = await import("@/lib/data/announcements");
});

describe("data query boundaries", () => {
    it("lists only approved teams and applies pagination and ban filters", async () => {
        const originalCount = prisma.team.count;
        const originalFind = prisma.team.findMany;
        let countArgs: unknown;
        let findArgs!: {
            where: { registration: { status: string }; user: { banned: boolean } };
            skip: number;
            take: number;
            orderBy: unknown;
        };
        try {
            prisma.team.count = (async (args: unknown) => {
                countArgs = args;
                return 5;
            }) as typeof prisma.team.count;
            prisma.team.findMany = (async (args: unknown) => {
                findArgs = args as typeof findArgs;
                return [];
            }) as unknown as typeof prisma.team.findMany;
            const result = await teams.listTeams({ page: 2, pageSize: 2, status: "BANNED" });
            assert.equal(result.meta.hasNextPage, true);
            assert.deepEqual(countArgs, { where: findArgs.where });
            assert.equal(findArgs.where.registration.status, "APPROVED");
            assert.equal(findArgs.where.user.banned, true);
            assert.equal(findArgs.skip, 2);
            assert.equal(findArgs.take, 2);
            assert.deepEqual(findArgs.orderBy, { createdAt: "desc" });
        } finally {
            prisma.team.count = originalCount;
            prisma.team.findMany = originalFind;
        }
    });

    it("prevents non-approved team detail reads", async () => {
        const originalFind = prisma.team.findFirst;
        let args!: { where: unknown };
        try {
            prisma.team.findFirst = (async (input: unknown) => {
                args = input as typeof args;
                return null;
            }) as unknown as typeof prisma.team.findFirst;
            assert.equal(await teams.getTeamDetail("team-1"), null);
            assert.deepEqual(args.where, { id: "team-1", registration: { status: "APPROVED" } });
        } finally {
            prisma.team.findFirst = originalFind;
        }
    });

    it("returns only approved non-archived kickoff team profiles", async () => {
        const originalFind = prisma.team.findMany;
        let findArgs!: { where: unknown; select: unknown; orderBy: unknown };
        try {
            prisma.team.findMany = (async (input: unknown) => {
                findArgs = input as typeof findArgs;
                return [{ id: "team-1", displayName: "Orbit", imageUrl: null }];
            }) as unknown as typeof prisma.team.findMany;

            assert.deepEqual(await teams.getApprovedKickoffTeamProfiles(), [
                { id: "team-1", displayName: "Orbit", imageUrl: null },
            ]);
            assert.deepEqual(findArgs.where, { registration: { status: "APPROVED" }, archivedAt: null });
            assert.deepEqual(findArgs.select, { id: true, displayName: true, imageUrl: true });
            assert.deepEqual(findArgs.orderBy, [{ displayName: "asc" }, { createdAt: "asc" }]);
        } finally {
            prisma.team.findMany = originalFind;
        }
    });

    it("applies registration status, newest-first sorting, and pagination", async () => {
        const originalCount = prisma.registration.count;
        const originalFind = prisma.registration.findMany;
        let findArgs!: { where: unknown; orderBy: unknown; skip: number };
        try {
            prisma.registration.count = (async () => 3) as typeof prisma.registration.count;
            prisma.registration.findMany = (async (input: unknown) => {
                findArgs = input as typeof findArgs;
                return [];
            }) as unknown as typeof prisma.registration.findMany;
            const result = await registrations.listRegistrations({ page: 2, pageSize: 1, status: "PENDING" });
            assert.deepEqual(findArgs.where, { status: "PENDING" });
            assert.deepEqual(findArgs.orderBy, { createdAt: "desc" });
            assert.equal(findArgs.skip, 1);
            assert.equal(result.meta.hasNextPage, true);
        } finally {
            prisma.registration.count = originalCount;
            prisma.registration.findMany = originalFind;
        }
    });

    it("filters registrations by program and returns program and status counts", async () => {
        const originalCount = prisma.registration.count;
        const originalFind = prisma.registration.findMany;
        const originalGroupBy = prisma.registration.groupBy;
        let findArgs!: { where: unknown };
        let groupByArgs!: unknown;
        const countArgs: unknown[] = [];
        try {
            prisma.registration.count = (async (input: unknown) => {
                countArgs.push(input);
                return countArgs.length;
            }) as typeof prisma.registration.count;
            prisma.registration.findMany = (async (input: unknown) => {
                findArgs = input as typeof findArgs;
                return [];
            }) as unknown as typeof prisma.registration.findMany;
            prisma.registration.groupBy = (async (input: unknown) => {
                groupByArgs = input;
                return [
                    { status: "PENDING", _count: { _all: 2 } },
                    { status: "APPROVED", _count: { _all: 5 } },
                    { status: "WITHDRAWN", _count: { _all: 4 } },
                ];
            }) as unknown as typeof prisma.registration.groupBy;

            await registrations.listRegistrations({
                page: 1,
                pageSize: 20,
                status: "APPROVED",
                program: "INTERNATIONAL_PROGRAM",
            });
            assert.deepEqual(findArgs.where, {
                status: "APPROVED",
                team: { is: { program: "INTERNATIONAL_PROGRAM" } },
            });

            countArgs.length = 0;
            const counts = await registrations.getRegistrationProgramCounts({ status: "PENDING" });
            assert.deepEqual(counts, { total: 1, thaiProgram: 2, internationalProgram: 3 });
            assert.deepEqual(countArgs, [
                { where: { status: "PENDING" } },
                { where: { status: "PENDING", team: { is: { program: "THAI_PROGRAM" } } } },
                { where: { status: "PENDING", team: { is: { program: "INTERNATIONAL_PROGRAM" } } } },
            ]);

            const statusCounts = await registrations.getRegistrationStatusCounts({ program: "THAI_PROGRAM" });
            assert.deepEqual(statusCounts, { all: 11, pending: 2, approved: 5, rejected: 0, withdrawn: 4 });
            assert.deepEqual(groupByArgs, {
                by: ["status"],
                where: { team: { is: { program: "THAI_PROGRAM" } } },
                _count: { _all: true },
            });
        } finally {
            prisma.registration.count = originalCount;
            prisma.registration.findMany = originalFind;
            prisma.registration.groupBy = originalGroupBy;
        }
    });

    it("restricts public announcements and searches title or content case-insensitively", async () => {
        const originalFind = prisma.announcement.findMany;
        const originalCount = prisma.announcement.count;
        const originalTransaction = prisma.$transaction;
        let findArgs!: { where: { status: string; OR: unknown }; orderBy: unknown };
        try {
            prisma.announcement.findMany = (async (input: unknown) => {
                findArgs = input as typeof findArgs;
                return [];
            }) as unknown as typeof prisma.announcement.findMany;
            prisma.announcement.count = (async () => 0) as typeof prisma.announcement.count;
            prisma.$transaction = (async (promises: Promise<unknown>[]) =>
                Promise.all(promises)) as typeof prisma.$transaction;
            await announcements.listPublicAnnouncements({ page: 1, pageSize: 10, search: "  launch  " });
            assert.equal(findArgs.where.status, "PUBLISHED");
            assert.deepEqual(findArgs.where.OR, [
                { title: { contains: "launch", mode: "insensitive" } },
                { content: { contains: "launch", mode: "insensitive" } },
            ]);
            assert.deepEqual(findArgs.orderBy, [{ publishedAt: "desc" }, { createdAt: "desc" }]);
        } finally {
            prisma.announcement.findMany = originalFind;
            prisma.announcement.count = originalCount;
            prisma.$transaction = originalTransaction;
        }
    });

    it("lists approved teams with correct status filters and pagination", async () => {
        const originalCount = prisma.team.count;
        const originalFind = prisma.team.findMany;

        let countArgs: unknown;
        let findArgs!: {
            where: unknown;
            skip: number;
            take: number;
            orderBy: unknown;
        };

        const now = new Date("2026-11-14T09:00:00.000Z");
        mock.timers.enable({ apis: ["Date"], now });

        const cases = [
            {
                status: "BANNED" as const,
                expectedWhere: {
                    registration: { status: "APPROVED" },
                    archivedAt: null,
                    user: {
                        banned: true,
                        OR: [{ banExpires: null }, { banExpires: { gt: now } }],
                    },
                },
            },
            {
                status: "ACTIVE" as const,
                expectedWhere: {
                    registration: { status: "APPROVED" },
                    archivedAt: null,
                    user: {
                        OR: [{ banned: false }, { banned: true, banExpires: { lte: now } }],
                    },
                },
            },
            {
                status: "ARCHIVED" as const,
                expectedWhere: {
                    registration: { status: "APPROVED" },
                    archivedAt: { not: null },
                },
            },
            {
                status: undefined,
                expectedWhere: {
                    registration: { status: "APPROVED" },
                },
            },
        ];

        try {
            prisma.team.count = (async (args: unknown) => {
                countArgs = args;
                return 5;
            }) as typeof prisma.team.count;

            prisma.team.findMany = (async (args: unknown) => {
                findArgs = args as typeof findArgs;
                return [];
            }) as unknown as typeof prisma.team.findMany;

            for (const testCase of cases) {
                const result = await teams.listTeams({
                    page: 2,
                    pageSize: 2,
                    ...(testCase.status ? { status: testCase.status } : {}),
                });

                assert.deepEqual(findArgs.where, testCase.expectedWhere);
                assert.deepEqual(countArgs, { where: findArgs.where });
                assert.equal(findArgs.skip, 2);
                assert.equal(findArgs.take, 2);
                assert.deepEqual(findArgs.orderBy, { createdAt: "desc" });
                assert.equal(result.meta.hasNextPage, true);
            }
        } finally {
            prisma.team.count = originalCount;
            prisma.team.findMany = originalFind;
            mock.timers.reset();
        }
    });
});
