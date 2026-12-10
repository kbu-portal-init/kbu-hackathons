import assert from "node:assert/strict";
import { before, beforeEach, it } from "node:test";

let page: typeof import("@/app/(stage)/winner-stage/podium/page").default;
let launcher: typeof import("@/app/(management)/panel/winners/_components/winner-podium-launch").WinnerPodiumLaunch;
let content: typeof import("@/app/(stage)/winner-stage/podium/_components/winner-podium-content").WinnerPodiumContent;
let allowed = false;
let guardCalls = 0;
let reads = 0;

before(async () => {
    require.cache[require.resolve("@/lib/auth/guards")] = {
        loaded: true,
        exports: {
            requireOrganizerOrAdmin: async () => {
                guardCalls++;
                if (!allowed) throw new Error("access denied");
            },
        },
    } as NodeJS.Module;
    require.cache[require.resolve("@/lib/data/winners")] = {
        loaded: true,
        exports: {
            getWinnerPodium: async () => {
                reads++;
                return { readyCount: 2, winners: null };
            },
        },
    } as NodeJS.Module;
    ({ default: page } = await import("@/app/(stage)/winner-stage/podium/page"));
    ({ WinnerPodiumLaunch: launcher } = await import(
        "@/app/(management)/panel/winners/_components/winner-podium-launch"
    ));
    ({ WinnerPodiumContent: content } = await import(
        "@/app/(stage)/winner-stage/podium/_components/winner-podium-content"
    ));
});

beforeEach(() => {
    allowed = false;
    guardCalls = 0;
    reads = 0;
});

it("denies the podium route before returning its shell or reading any winners", async () => {
    await assert.rejects(page, /access denied/);
    assert.equal(guardCalls, 1);
    assert.equal(reads, 0);
});

it("denies the launcher's read before checking readiness", async () => {
    await assert.rejects(launcher, /access denied/);
    assert.equal(guardCalls, 1);
    assert.equal(reads, 0);
});

it("authorizes the page shell before the podium content reads current readiness", async () => {
    allowed = true;
    assert.ok(await page());
    assert.equal(guardCalls, 1);
    assert.equal(reads, 0);
    const result = await content();
    assert.equal(reads, 1);
    assert.deepEqual(result.props.podium, { readyCount: 2, winners: null });
});

it("loads launcher readiness without accepting table filters or pagination", async () => {
    allowed = true;
    const result = await launcher();
    assert.equal(guardCalls, 1);
    assert.equal(reads, 1);
    assert.equal(result.props.readyCount, 2);
});
