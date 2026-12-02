import assert from "node:assert/strict";
import { before, beforeEach, describe, it } from "node:test";
import { mockModule as mock } from "@/tests/helpers/mocks";

let teamSession: unknown = { team: { id: "team-1" }, user: { id: "user-1", role: "team" } };
let serviceCalls: unknown[][] = [];

const serverOnlyPath = require.resolve("server-only");
require.cache[serverOnlyPath] = { exports: {} } as NodeJS.Module;

mock("next/cache", { revalidatePath: () => {} });
mock("@/lib/auth/guards", {
    requireApprovedTeam: async () => {
        if (!teamSession) throw new Error("redirect:/login");
        return teamSession;
    },
});
mock("@/lib/services/submissions", {
    saveTeamSubmission: async (...args: unknown[]) => {
        serviceCalls.push(args);
        return { ok: true, data: { id: "submission-1" } };
    },
});

let saveSubmission: typeof import("@/actions/participant/submissions").saveSubmission;

before(async () => {
    ({ saveSubmission } = await import("@/actions/participant/submissions"));
});

beforeEach(() => {
    teamSession = { team: { id: "team-1" }, user: { id: "user-1", role: "team" } };
    serviceCalls = [];
});

const validSubmission = {
    title: "Project",
    summary: "A useful project",
    problem: "A real problem",
    targetUsers: "Students",
    solution: "A practical solution",
    technologyStack: "Next.js",
    repositoryUrl: "https://github.com/kbu/project",
};

describe("submission action URL validation", () => {
    it("allows drafts without a presentation URL and delegates them as drafts", async () => {
        const result = await saveSubmission(validSubmission, false);

        assert.equal(result.ok, true);
        assert.equal(serviceCalls.length, 1);
        assert.equal(serviceCalls[0][2], false);

        const blankResult = await saveSubmission({ ...validSubmission, presentationUrl: "" }, false);
        assert.equal(blankResult.ok, true);
        assert.equal(serviceCalls.length, 2);
        assert.equal(
            serviceCalls[1][1] && (serviceCalls[1][1] as { presentationUrl?: string }).presentationUrl,
            undefined,
        );
    });

    it("returns a presentation field error before the service for invalid finalizations", async () => {
        for (const presentationUrl of [undefined, "", "not-a-url"]) {
            const input = { ...validSubmission, presentationUrl };
            const result = await saveSubmission(input, true);

            assert.equal(result.ok, false);
            if (!result.ok) {
                assert.equal(result.error.code, "VALIDATION_ERROR");
                assert.equal(result.error.fieldErrors?.presentationUrl?.length, 1);
            }
        }

        assert.equal(serviceCalls.length, 0);
    });

    it("delegates a valid finalization to the service", async () => {
        const result = await saveSubmission(
            { ...validSubmission, presentationUrl: "https://www.figma.com/file/project" },
            true,
        );

        assert.equal(result.ok, true);
        assert.equal(serviceCalls.length, 1);
        assert.equal(serviceCalls[0][2], true);
    });
});
