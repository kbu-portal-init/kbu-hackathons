import assert from "node:assert/strict";
import { describe, it } from "node:test";

process.env.NEXT_PUBLIC_R2_PUBLIC_URL = "https://media.example.test/";

describe("gallery service", () => {
    it("rejects an upload reference outside the team gallery prefix", async () => {
        const serverOnlyPath = require.resolve("server-only");
        require.cache[serverOnlyPath] = { exports: {} } as NodeJS.Module;
        const { submitTeamGalleryImage } = await import("@/lib/services/gallery");
        const result = await submitTeamGalleryImage(
            {
                imageUrl: "https://media.example.test/uploads/other-team/gallery/image.webp",
                imageKey: "uploads/other-team/gallery/image.webp",
            },
            "team-user-1",
            "team-1",
        );

        assert.equal(result.ok, false);
        if (!result.ok) assert.equal(result.error.code, "INVALID_GALLERY_IMAGE");
    });
});
