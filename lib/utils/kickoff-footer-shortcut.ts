type KeyboardTargetLike = {
    isContentEditable?: boolean;
    tagName?: string;
    getAttribute?: (name: string) => string | null;
};

type StageFooterShortcutEvent = {
    altKey: boolean;
    code: string;
    ctrlKey: boolean;
    defaultPrevented: boolean;
    key: string;
    metaKey: boolean;
    repeat: boolean;
    shiftKey: boolean;
    target: unknown;
};

function isEditableTarget(target: unknown): boolean {
    if (target === null || typeof target !== "object") return false;

    const element = target as KeyboardTargetLike;
    const tagName = element.tagName?.toUpperCase();
    return (
        element.isContentEditable === true ||
        tagName === "INPUT" ||
        tagName === "SELECT" ||
        tagName === "TEXTAREA" ||
        element.getAttribute?.("role") === "textbox"
    );
}

export function isStageFooterShortcut(event: StageFooterShortcutEvent): boolean {
    return (
        event.key === "F8" &&
        event.code === "F8" &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey &&
        !event.defaultPrevented &&
        !event.repeat &&
        !isEditableTarget(event.target)
    );
}

export const isKickoffFooterShortcut = isStageFooterShortcut;
