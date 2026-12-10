import type { WinnerPlacement } from "@/lib/contracts/winners";

export const placementDetails: Record<WinnerPlacement, { label: string; emoji: string }> = {
    FIRST_RUNNER_UP: { label: "1st runner-up", emoji: "\u{1F948}" },
    WINNER: { label: "Winner", emoji: "\u{1F3C6}" },
    SECOND_RUNNER_UP: { label: "2nd runner-up", emoji: "\u{1F949}" },
};
