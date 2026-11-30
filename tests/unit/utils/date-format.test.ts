import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatDateForDisplay, formatDateTimeForDisplay } from "@/lib/utils/date-format";

describe("date formatting", () => {
    it("uses the configured time zone instead of the runtime's local time zone", () => {
        const originalTimeZone = process.env.TZ;
        process.env.TZ = "UTC";

        try {
            const value = "2026-02-28T17:30:00.000Z";

            assert.equal(formatDateForDisplay(value), "Mar 1, 2026");
            assert.equal(formatDateTimeForDisplay(value), "3/1/2026, 12:30:00 AM");
        } finally {
            if (originalTimeZone === undefined) {
                delete process.env.TZ;
            } else {
                process.env.TZ = originalTimeZone;
            }
        }
    });
});
