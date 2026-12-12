import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { creditMemberOrderSchema, creditMemberSchema } from "@/lib/contracts/credits";

describe("credits contracts", () => {
    it("accepts an optional member role", () => {
        const result = creditMemberSchema.safeParse({
            categoryId: "category-1",
            name: "Ada Lovelace",
            role: "Technical mentor",
        });

        assert.equal(result.success, true);
    });

    it("validates a complete member order", () => {
        assert.deepEqual(creditMemberOrderSchema.parse({ categoryId: "category-1", memberIds: ["a", "b"] }), {
            categoryId: "category-1",
            memberIds: ["a", "b"],
        });
        assert.equal(creditMemberOrderSchema.safeParse({ categoryId: "category-1", memberIds: [] }).success, false);
    });
});
