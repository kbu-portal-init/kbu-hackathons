import assert from "node:assert/strict";
import { before, beforeEach, it } from "node:test";

let spinPitchOrder: typeof import("@/lib/services/pitch-day").spinPitchOrder;
let reorderPitchOrder: typeof import("@/lib/services/pitch-day").reorderPitchOrder;
let session: { id: string; name: string; entries: { teamId: string }[] } | null;
let eligible: string[];
let entries: { teamId: string; position: number; sessionId: string }[];
let audits: { actorId: string; action: string; details: { teamIds: string[] } }[];
let operations: string[];
let failRead: boolean;
let tags: string[];

const tx = {
    $executeRaw: async () => {
        operations.push("lock");
    },
    team: {
        findMany: async () => eligible.map((id) => ({ id })),
        count: async ({ where }: { where: { submission?: unknown } }) =>
            where.submission ? eligible.length : eligible.length + 2,
    },
    pitchSession: {
        findFirst: async () => {
            operations.push("read");
            if (failRead) throw new Error("Database unavailable");
            return session;
        },
        create: async ({ data }: { data: { id: string; name: string } }) => {
            operations.push("create");
            session = { ...data, entries: [] };
            return session;
        },
        findUniqueOrThrow: async () => ({ ...session, entries: [] }),
    },
    pitchSessionEntry: {
        deleteMany: async () => {
            operations.push("delete");
        },
        createMany: async ({ data }: { data: typeof entries }) => {
            entries = data;
            if (session) session.entries = data.map(({ teamId }) => ({ teamId }));
        },
    },
    auditLog: {
        create: async ({ data }: { data: (typeof audits)[number] }) => {
            audits.push(data);
        },
    },
};

before(async () => {
    require.cache[require.resolve("server-only")] = { exports: {} } as NodeJS.Module;
    require.cache[require.resolve("next/cache")] = {
        exports: { updateTag: (tag: string) => tags.push(tag) },
    } as NodeJS.Module;
    require.cache[require.resolve("@/lib/prisma")] = {
        loaded: true,
        exports: {
            __esModule: true,
            default: { $transaction: async (run: (client: typeof tx) => Promise<unknown>) => run(tx) },
        },
    } as NodeJS.Module;
    ({ spinPitchOrder, reorderPitchOrder } = await import("@/lib/services/pitch-day"));
});

beforeEach(() => {
    session = { id: "existing-session", name: "Pitch Day 2", entries: [{ teamId: "a" }, { teamId: "b" }] };
    eligible = ["a", "b"];
    entries = [];
    audits = [];
    operations = [];
    tags = [];
    failRead = false;
});

it("locks before discovery, creates a canonical first session and audits every eligible team once", async () => {
    session = null;
    const result = await spinPitchOrder("organizer");
    assert.equal(result.ok, true);
    assert.deepEqual(operations.slice(0, 3), ["lock", "read", "create"]);
    assert.deepEqual(entries.map((entry) => entry.teamId).sort(), eligible);
    assert.deepEqual(
        entries.map((entry) => entry.position),
        [0, 1],
    );
    assert.ok(entries.every((entry) => entry.sessionId === "pitch-day-2"));
    assert.equal(audits[0].actorId, "organizer");
    assert.equal(audits[0].action, "PITCH_ORDER_SPUN");
    assert.deepEqual(
        audits[0].details.teamIds,
        entries.map((entry) => entry.teamId),
    );
    assert.deepEqual(tags, ["pitch-day"]);
    if (result.ok) {
        assert.equal(result.data.eligibleCount, 4);
        assert.equal(result.data.missingSubmissionCount, 2);
    }
});

it("reuses existing session identity without creating or deleting sessions", async () => {
    await spinPitchOrder("admin");
    assert.ok(!operations.includes("create"));
    assert.ok(entries.every((entry) => entry.sessionId === "existing-session"));
});

it("preserves requested order and appends newly eligible teams", async () => {
    eligible.push("c");
    const result = await reorderPitchOrder({ sessionId: "existing-session", teamIds: ["b", "a"] }, "admin");
    assert.equal(result.ok, true);
    assert.deepEqual(
        entries.map((entry) => entry.teamId),
        ["b", "a", "c"],
    );
    assert.equal(audits[0].action, "PITCH_ORDER_REORDERED");
});

for (const [label, teamIds, sessionId] of [
    ["duplicate", ["a", "a"], "existing-session"],
    ["foreign/ineligible", ["a", "x"], "existing-session"],
    ["missing saved", ["a"], "existing-session"],
    ["wrong session", ["a", "b"], "other-session"],
] as const) {
    it(`rejects ${label} input before replacing entries or auditing`, async () => {
        const result = await reorderPitchOrder({ sessionId, teamIds: [...teamIds] }, "admin");
        assert.equal(result.ok, false);
        assert.ok(!operations.includes("delete"));
        assert.deepEqual(audits, []);
        assert.deepEqual(tags, []);
    });
}

it("allows removing saved teams that are no longer eligible", async () => {
    eligible = ["b"];
    const result = await reorderPitchOrder({ sessionId: "existing-session", teamIds: ["b"] }, "admin");
    assert.equal(result.ok, true);
    assert.deepEqual(
        entries.map((entry) => entry.teamId),
        ["b"],
    );
});

it("returns a recoverable failure for session reads and empty draws", async () => {
    failRead = true;
    assert.equal((await spinPitchOrder("admin")).ok, false);
    failRead = false;
    eligible = [];
    assert.equal((await spinPitchOrder("admin")).ok, false);
    assert.ok(!operations.includes("delete"));
});
