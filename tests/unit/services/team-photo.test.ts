import assert from "node:assert/strict";
import { before, beforeEach, it } from "node:test";
import { mockModule } from "@/tests/helpers/mocks";

let role = "organizer";
let exists = true;
let linkedWinner = true;
const writes: unknown[] = [];
const audits: unknown[] = [];
const events: unknown[] = [];
let updateTeamPhoto: typeof import("@/lib/services/team-photo").updateTeamPhoto;

before(async () => {
    mockModule("server-only", {});
    mockModule("@/lib/auth/guards", {
        requireOrganizerOrAdmin: async () => {
            if (role !== "organizer" && role !== "admin") throw new Error("denied");
            return { user: { id: "staff-1", role } };
        },
    });
    mockModule("@/lib/r2", {
        isOwnedR2PublicUrl: (url: string, prefix: string) => url.startsWith(`https://cdn.test/${prefix}/`),
    });
    mockModule("@/lib/realtime/winner-show", {
        publishWinnerChangedEvent: async (event: unknown) => {
            events.push(event);
        },
    });
    const tx = {
        team: {
            findUnique: async () =>
                exists ? { id: "team-1", teamImageUrl: "https://cdn.test/uploads/winners/old.webp" } : null,
            update: async (args: unknown) => {
                writes.push(args);
            },
        },
        auditLog: {
            create: async (args: unknown) => {
                audits.push(args);
            },
        },
        winner: { findMany: async () => (linkedWinner ? [{ placement: "WINNER" }] : []) },
    };
    mockModule("@/lib/prisma", {
        __esModule: true,
        default: { $transaction: async (fn: (client: typeof tx) => unknown) => fn(tx) },
    });
    ({ updateTeamPhoto } = await import("@/lib/services/team-photo"));
});

beforeEach(() => {
    role = "organizer";
    exists = true;
    linkedWinner = true;
    writes.length = 0;
    audits.length = 0;
    events.length = 0;
});

it("rejects direct participant and unauthenticated service calls", async () => {
    for (const denied of ["team", "none"]) {
        role = denied;
        await assert.rejects(() => updateTeamPhoto({ teamId: "team-1", teamImageUrl: null }), /denied/);
    }
    assert.equal(writes.length, 0);
});

it("accepts staff photo changes, audits them, and refreshes the linked winner without changing reveal state", async () => {
    for (const allowed of ["organizer", "admin"]) {
        role = allowed;
        const teamImageUrl = "https://cdn.test/uploads/team-photos/team-1/photo.webp";
        assert.deepEqual(await updateTeamPhoto({ teamId: "team-1", teamImageUrl }), {
            ok: true,
            data: { teamId: "team-1", teamImageUrl },
        });
        assert.deepEqual(writes.at(-1), { where: { id: "team-1" }, data: { teamImageUrl } });
        assert.deepEqual(events.at(-1), { placements: ["WINNER"] });
    }
    assert.equal(audits.length, 2);
});

it("clears migrated photos and works for teams with no winner", async () => {
    linkedWinner = false;
    assert.equal((await updateTeamPhoto({ teamId: "team-1", teamImageUrl: null })).ok, true);
    assert.deepEqual(writes[0], { where: { id: "team-1" }, data: { teamImageUrl: null } });
    assert.equal(events.length, 0);
});

it("rejects external URLs, legacy uploads, and other teams' photos", async () => {
    for (const teamImageUrl of [
        "https://evil.test/photo.webp",
        "https://cdn.test/uploads/winners/old.webp",
        "https://cdn.test/uploads/team-photos/team-2/photo.webp",
    ]) {
        assert.equal((await updateTeamPhoto({ teamId: "team-1", teamImageUrl })).ok, false);
    }
    assert.equal(writes.length, 0);
});

it("does not write or publish when the team is missing", async () => {
    exists = false;
    const result = await updateTeamPhoto({ teamId: "missing", teamImageUrl: null });
    assert.equal(result.ok, false);
    assert.equal(writes.length, 0);
    assert.equal(events.length, 0);
});
