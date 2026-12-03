import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { mockModule as mock } from "@/tests/helpers/mocks";

mock("next/cache", {
    revalidateTag: () => {},
    unstable_cache: (fn: () => unknown) => fn,
});

let prisma: typeof import("@/lib/prisma").default;
let kickoff: typeof import("@/lib/data/kickoff");

before(async () => {
    const serverOnlyPath = require.resolve("server-only");
    require.cache[serverOnlyPath] = { exports: {} } as NodeJS.Module;
    ({ default: prisma } = await import("@/lib/prisma"));
    kickoff = await import("@/lib/data/kickoff");
});

function record(revealAt: Date) {
    return {
        id: 1,
        revealAt,
        headline: "We are live",
        subtitle: "Sub",
        detail: "Detail",
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-02T00:00:00.000Z"),
    };
}

describe("kickoff stage data", () => {
    it("hides content while revealAt is in the future and reveals it after", async () => {
        const originalFind = prisma.kickoffConfig.findUnique;
        try {
            prisma.kickoffConfig.findUnique = (async () =>
                record(new Date("2099-01-01T00:00:00.000Z"))) as typeof prisma.kickoffConfig.findUnique;
            const before = await kickoff.getKickoffStage();
            assert.equal(before?.revealed, false);
            assert.equal(before?.content, null);

            prisma.kickoffConfig.findUnique = (async () =>
                record(new Date("2020-01-01T00:00:00.000Z"))) as typeof prisma.kickoffConfig.findUnique;
            const after = await kickoff.getKickoffStage();
            assert.equal(after?.revealed, true);
            assert.equal(after?.content?.headline, "We are live");
        } finally {
            prisma.kickoffConfig.findUnique = originalFind;
        }
    });

    it("returns null when no kickoff row exists", async () => {
        const originalFind = prisma.kickoffConfig.findUnique;
        try {
            prisma.kickoffConfig.findUnique = (async () => null) as typeof prisma.kickoffConfig.findUnique;
            assert.equal(await kickoff.getKickoffStage(), null);
        } finally {
            prisma.kickoffConfig.findUnique = originalFind;
        }
    });
});
