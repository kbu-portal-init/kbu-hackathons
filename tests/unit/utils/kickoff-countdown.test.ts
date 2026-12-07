import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getKickoffCountdown } from "@/lib/utils/kickoff-countdown";

const deadline = "2026-12-07T12:34:56.000Z";
const deadlineMs = Date.parse(deadline);

describe("kickoff countdown", () => {
    it("decomposes the remaining time into display units", () => {
        const result = getKickoffCountdown(
            deadline,
            deadlineMs - (2 * 86_400_000 + 3 * 3_600_000 + 4 * 60_000 + 5_000),
        );

        assert.deepEqual(result, {
            status: "countdown",
            days: 2,
            hours: 3,
            minutes: 4,
            seconds: 5,
        });
    });

    it("closes at the exact deadline", () => {
        assert.deepEqual(getKickoffCountdown(deadline, deadlineMs), { status: "closed" });
    });

    it("closes after the deadline", () => {
        assert.deepEqual(getKickoffCountdown(deadline, deadlineMs + 1), { status: "closed" });
    });

    it("omits invalid or unavailable deadlines", () => {
        assert.equal(getKickoffCountdown(null, deadlineMs), null);
        assert.equal(getKickoffCountdown("not-a-date", deadlineMs), null);
        assert.equal(getKickoffCountdown(deadline, null), null);
    });
});
