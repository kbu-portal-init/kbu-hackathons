import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { mockModule as mock } from "@/tests/helpers/mocks";

const events: string[] = [];

mock("next/cache", {
    updateTag: (tag: string) => events.push(`update:${tag}`),
    unstable_cache: (fn: () => unknown) => fn,
});

let prisma: typeof import("@/lib/prisma").default;
let upsertKickoff: typeof import("@/lib/services/kickoff").upsertKickoff;

before(async () => {
    const serverOnlyPath = require.resolve("server-only");
    require.cache[serverOnlyPath] = { exports: {} } as NodeJS.Module;
    ({ default: prisma } = await import("@/lib/prisma"));
    ({ upsertKickoff } = await import("@/lib/services/kickoff"));
});

describe("kickoff service", () => {
    it("expires the public stage cache after the configuration transaction commits", async () => {
        const originalTransaction = prisma.$transaction;
        events.length = 0;

        try {
            prisma.$transaction = (async (callback: (tx: typeof prisma) => Promise<unknown>) => {
                await callback({
                    kickoffConfig: { upsert: async () => ({ id: 1 }) },
                    auditLog: { create: async () => ({}) },
                } as unknown as typeof prisma);
                events.push("commit");
            }) as unknown as typeof prisma.$transaction;

            const result = await upsertKickoff(
                {
                    revealAt: new Date("2099-01-01T00:00:00.000Z"),
                    headline: "Live",
                    subtitle: undefined,
                    detail: undefined,
                },
                "admin-1",
            );

            assert.deepEqual(result, { ok: true, data: { id: 1 } });
            assert.deepEqual(events, ["commit", "update:kickoff"]);
        } finally {
            prisma.$transaction = originalTransaction;
        }
    });
});
