import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getKickoffTheme, getKickoffThemeId, kickoffThemes } from "@/app/(stage)/kickoff/_components/kickoff-themes";

describe("kickoff theme presets", () => {
    it("keeps the stage presets paired with their audio files", () => {
        assert.deepEqual(
            kickoffThemes.map(({ id, audioSrc }) => ({ id, audioSrc })),
            [
                { id: "launch", audioSrc: "/audio/kickoff-beat.mp3" },
                { id: "midnight", audioSrc: "/audio/orvien-electronic-corporate-612068.mp3" },
                { id: "afterhours", audioSrc: "/audio/atlasaudio-upbeat-corporate-636762.mp3" },
                { id: "victory", audioSrc: "/audio/331music-spirit-of-victory-595019.mp3" },
            ],
        );
    });

    it("falls back to Launchpad for an unknown cookie value", () => {
        assert.equal(getKickoffThemeId("unknown"), "launch");
        assert.equal(getKickoffThemeId(undefined), "launch");
    });

    it("returns the selected preset definition", () => {
        assert.equal(getKickoffTheme("afterhours").audioSrc, "/audio/atlasaudio-upbeat-corporate-636762.mp3");
    });
});
