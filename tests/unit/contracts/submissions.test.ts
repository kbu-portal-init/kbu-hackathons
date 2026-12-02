import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { submissionFinalizationSchema, submissionSchema } from "@/lib/contracts/submissions";

const validSubmission = {
    title: "Project",
    summary: "A useful project",
    problem: "A real problem",
    targetUsers: "Students",
    solution: "A practical solution",
    technologyStack: "Next.js",
    repositoryUrl: "https://github.com/kbu/project",
};

describe("submission contracts", () => {
    it("allows missing or blank presentation URLs on drafts", () => {
        assert.equal(submissionSchema.safeParse(validSubmission).success, true);

        const blankUrl = submissionSchema.safeParse({ ...validSubmission, presentationUrl: "" });
        assert.equal(blankUrl.success, true);
        if (blankUrl.success) assert.equal(blankUrl.data.presentationUrl, undefined);
    });

    it("requires a syntactically valid presentation URL for finalization", () => {
        for (const presentationUrl of [undefined, "", "not-a-url"]) {
            const result = submissionFinalizationSchema.safeParse({ ...validSubmission, presentationUrl });
            assert.equal(result.success, false);
            if (!result.success) {
                assert.equal(
                    result.error.issues.some((issue) => issue.path.join(".") === "presentationUrl"),
                    true,
                );
            }
        }

        assert.equal(
            submissionFinalizationSchema.safeParse({
                ...validSubmission,
                presentationUrl: "https://docs.google.com/presentation/d/project",
            }).success,
            true,
        );
    });
});
