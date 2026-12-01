import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
    combineDateTimeInTimeZone,
    formatDateForDisplay,
    formatDateTimeForDisplay,
    formatTimeForDisplay,
    getDateTimeInputParts,
} from "@/lib/utils/date-format";

describe("date formatting", () => {
    it("uses the configured time zone instead of the runtime's local time zone", () => {
        const originalTimeZone = process.env.TZ;
        process.env.TZ = "UTC";

        try {
            const value = "2026-02-28T17:30:00.000Z";

            assert.equal(formatDateForDisplay(value), "Mar 1, 2026");
            assert.equal(formatDateTimeForDisplay(value), "3/1/2026, 12:30:00 AM");
            assert.deepEqual(getDateTimeInputParts(value), { date: "2026-03-01", time: "00:30" });
            assert.equal(combineDateTimeInTimeZone("2026-03-01", "00:30").toISOString(), value);
            assert.equal(formatTimeForDisplay("00:30"), "12:30 AM");
        } finally {
            if (originalTimeZone === undefined) {
                delete process.env.TZ;
            } else {
                process.env.TZ = originalTimeZone;
            }
        }
    });
});
