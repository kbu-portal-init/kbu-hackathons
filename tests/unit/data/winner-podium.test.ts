import assert from "node:assert/strict";
import { before, beforeEach, it } from "node:test";
import type { WinnerWithSubmission } from "@/lib/mappers/winners";

let getWinnerPodium: typeof import("@/lib/data/winners").getWinnerPodium;
let records: WinnerWithSubmission[] = [];
let calls: Array<{ where: { status: string; stageReadyAt: { not: null } } }> = [];
let failQuery = false;

function winner(
    placement: WinnerWithSubmission["placement"],
    overrides: Partial<WinnerWithSubmission> = {},
): WinnerWithSubmission {
    return {
        id: placement,
        placement,
        submissionId: `submission-${placement}`,
        summary: null,
        status: "PUBLISHED",
        stageReadyAt: new Date("2026-12-11T00:00:00.000Z"),
        publishedAt: null,
        createdById: "organizer-1",
        createdAt: new Date("2026-12-01T00:00:00.000Z"),
        updatedAt: new Date("2026-12-11T00:00:00.000Z"),
        submission: {
            id: `submission-${placement}`,
            teamId: `team-${placement}`,
            title: `Project ${placement}`,
            team: {
                displayName: `Team ${placement}`,
                imageUrl: "https://media.example.test/team.webp",
                teamImageUrl: null,
            },
        },
        ...overrides,
    };
}

before(async () => {
    require.cache[require.resolve("server-only")] = { exports: {} } as NodeJS.Module;
    require.cache[require.resolve("@/lib/prisma")] = {
        loaded: true,
        exports: {
            __esModule: true,
            default: {
                winner: {
                    findMany: async (input: (typeof calls)[number]) => {
                        calls.push(input);
                        if (failQuery) throw new Error("database unavailable");
                        return records.filter(
                            (record) =>
                                record.status === input.where.status &&
                                record.stageReadyAt !== input.where.stageReadyAt.not,
                        );
                    },
                },
            },
        },
    } as NodeJS.Module;
    ({ getWinnerPodium } = await import("@/lib/data/winners"));
});

beforeEach(() => {
    records = [];
    calls = [];
    failQuery = false;
});

it("withholds every team until all three placements are stage-ready", async () => {
    for (const rows of [[], [winner("WINNER")], [winner("WINNER"), winner("FIRST_RUNNER_UP")]]) {
        records = rows;
        assert.deepEqual(await getWinnerPodium(), { readyCount: rows.length, winners: null });
    }
});

it("excludes drafts, archived records and published records without stage readiness", async () => {
    records = [
        winner("WINNER", { status: "DRAFT" }),
        winner("FIRST_RUNNER_UP", { status: "ARCHIVED" }),
        winner("SECOND_RUNNER_UP", { stageReadyAt: null, publishedAt: new Date() }),
    ];
    assert.deepEqual(await getWinnerPodium(), { readyCount: 0, winners: null });
    assert.deepEqual(calls[0].where, { status: "PUBLISHED", stageReadyAt: { not: null } });
});

it("loads the complete podium in one read without requiring homepage publication or a show session", async () => {
    records = [winner("SECOND_RUNNER_UP"), winner("WINNER"), winner("FIRST_RUNNER_UP")];
    const podium = await getWinnerPodium();
    assert.equal(calls.length, 1);
    assert.equal(podium.readyCount, 3);
    assert.ok(podium.winners);
    assert.deepEqual(Object.keys(podium.winners), ["WINNER", "FIRST_RUNNER_UP", "SECOND_RUNNER_UP"]);
    assert.equal(podium.winners.WINNER.teamName, "Team WINNER");
    assert.equal(podium.winners.WINNER.projectName, "Project WINNER");
    assert.equal(podium.winners.WINNER.publishedAt, null);
    assert.equal(podium.winners.WINNER.createdAt, "2026-12-01T00:00:00.000Z");
    assert.equal("createdById" in podium.winners.WINNER, false);
    assert.equal("submission" in podium.winners.WINNER, false);
});

it("uses the team photo, falls back to the logo, and leaves missing images null", async () => {
    const first = winner("WINNER");
    first.submission.team.teamImageUrl = "https://media.example.test/photo.webp";
    const third = winner("SECOND_RUNNER_UP");
    third.submission.team.imageUrl = null;
    records = [first, winner("FIRST_RUNNER_UP"), third];
    const podium = await getWinnerPodium();
    assert.equal(podium.winners?.WINNER.imageUrl, "https://media.example.test/photo.webp");
    assert.equal(podium.winners?.WINNER.teamLogoUrl, "https://media.example.test/team.webp");
    assert.equal(podium.winners?.SECOND_RUNNER_UP.imageUrl, null);
    assert.equal(podium.winners?.FIRST_RUNNER_UP.imageUrl, "https://media.example.test/team.webp");
    records = records.filter((record) => record.placement !== "WINNER");
    assert.deepEqual(await getWinnerPodium(), { readyCount: 2, winners: null });
});

it("propagates read failures to the page error boundary", async () => {
    failQuery = true;
    await assert.rejects(getWinnerPodium, /database unavailable/);
});
