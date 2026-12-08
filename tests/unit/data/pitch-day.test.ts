import assert from "node:assert/strict";
import { before, it } from "node:test";

let getEligiblePitchTeams: typeof import("@/lib/data/pitch-day").getEligiblePitchTeams;
let getPitchSession: typeof import("@/lib/data/pitch-day").getPitchSession;
let rows: unknown[] = [];
let query: unknown;
let sessionQuery: unknown;

before(async () => {
    require.cache[require.resolve("server-only")] = { exports: {} } as NodeJS.Module;
    require.cache[require.resolve("@/lib/prisma")] = {
        loaded: true,
        exports: {
            __esModule: true,
            default: {
                team: {
                    findMany: async (args: unknown) => {
                        query = args;
                        return rows;
                    },
                    count: async () => rows.length,
                },
                pitchSession: {
                    findFirst: async (args: unknown) => {
                        sessionQuery = args;
                        return null;
                    },
                },
            },
        },
    } as NodeJS.Module;
    ({ getEligiblePitchTeams, getPitchSession } = await import("@/lib/data/pitch-day"));
});

it("loads draw candidates without creating or requiring a saved pitch session", async () => {
    rows = [
        {
            id: "new-eligible-team",
            displayName: "Demo",
            imageUrl: null,
            members: [],
            submission: {
                title: "Lorem Ipsum",
                summary: "Lorem",
                problem: "Lorem",
                targetUsers: "Lorem",
                solution: "Lorem",
                technologyStack: "Lorem",
                repositoryUrl: "https://example.com/repo",
                demoUrl: null,
                presentationUrl: "https://example.com/slides",
                demoVideoUrl: null,
                additionalNotes: null,
            },
        },
    ];
    const session = await getPitchSession();
    assert.equal(session.id, "");
    assert.deepEqual(session.teams, []);
    const teams = await getEligiblePitchTeams();
    assert.equal(teams.length, 1);
    assert.equal(teams[0].id, "new-eligible-team");
    assert.equal(teams[0].projectTitle, "Lorem Ipsum");
    assert.deepEqual((query as { where: unknown }).where, {
        registration: { status: "APPROVED" },
        archivedAt: null,
        submission: { status: "SUBMITTED" },
    });
});

it("returns an empty draw when no eligible teams exist", async () => {
    rows = [];
    assert.deepEqual(await getEligiblePitchTeams(), []);
});

it("filters saved entries by current eligibility without changing their saved order", async () => {
    await getPitchSession();
    const args = sessionQuery as { orderBy: unknown; include: { entries: { where: unknown; orderBy: unknown } } };
    assert.deepEqual(args.orderBy, [{ createdAt: "asc" }, { id: "asc" }]);
    assert.deepEqual(args.include.entries.where, {
        team: {
            registration: { status: "APPROVED" },
            archivedAt: null,
            submission: { status: "SUBMITTED" },
        },
    });
    assert.deepEqual(args.include.entries.orderBy, { position: "asc" });
});
