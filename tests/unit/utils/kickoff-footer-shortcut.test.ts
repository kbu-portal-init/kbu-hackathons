import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isKickoffFooterShortcut } from "@/lib/utils/kickoff-footer-shortcut";

function event(overrides: Partial<Parameters<typeof isKickoffFooterShortcut>[0]> = {}) {
    return {
        altKey: false,
        code: "F8",
        ctrlKey: false,
        defaultPrevented: false,
        key: "F8",
        metaKey: false,
        repeat: false,
        shiftKey: false,
        target: null,
        ...overrides,
    };
}

describe("kickoff footer shortcut", () => {
    it("accepts an unmodified F8 press", () => {
        assert.equal(isKickoffFooterShortcut(event()), true);
    });

    it("ignores modified, repeated, prevented, or non-F8 events", () => {
        assert.equal(isKickoffFooterShortcut(event({ ctrlKey: true })), false);
        assert.equal(isKickoffFooterShortcut(event({ altKey: true })), false);
        assert.equal(isKickoffFooterShortcut(event({ metaKey: true })), false);
        assert.equal(isKickoffFooterShortcut(event({ shiftKey: true })), false);
        assert.equal(isKickoffFooterShortcut(event({ repeat: true })), false);
        assert.equal(isKickoffFooterShortcut(event({ defaultPrevented: true })), false);
        assert.equal(isKickoffFooterShortcut(event({ key: "F7", code: "F7" })), false);
    });

    it("ignores F8 while focus is in an editable element", () => {
        assert.equal(isKickoffFooterShortcut(event({ target: { tagName: "input" } })), false);
        assert.equal(isKickoffFooterShortcut(event({ target: { tagName: "TEXTAREA" } })), false);
        assert.equal(isKickoffFooterShortcut(event({ target: { isContentEditable: true } })), false);
        assert.equal(
            isKickoffFooterShortcut(
                event({ target: { getAttribute: (name: string) => (name === "role" ? "textbox" : null) } }),
            ),
            false,
        );
    });
});
