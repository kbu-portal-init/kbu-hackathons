import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { hasEventEnded } from "@/lib/utils/event-time";

describe("event end time", () => {
    const endsAt = "2026-12-03T12:00:00.000Z";
    const endTimestamp = Date.parse(endsAt);

    it("keeps the event active before its end time", () => {
        assert.equal(hasEventEnded(endsAt, endTimestamp - 1), false);
    });

    it("considers the event ended at or after its end time", () => {
        assert.equal(hasEventEnded(endsAt, endTimestamp), true);
        assert.equal(hasEventEnded(endsAt, endTimestamp + 1), true);
    });

    it("keeps the CTA visible when no end time is configured", () => {
        assert.equal(hasEventEnded(null, endTimestamp), false);
    });
});
