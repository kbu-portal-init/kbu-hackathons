import type { WinnerShowSession } from "@/generated/prisma/client";
import type { WinnerShowDTO, WinnerShowEvent } from "@/lib/contracts/winners";

export function mapWinnerShowToDTO(session: WinnerShowSession): WinnerShowDTO {
    return {
        id: session.id,
        phase: session.phase,
        activePlacement: session.activePlacement,
        revision: session.revision,
        updatedAt: session.updatedAt.toISOString(),
    };
}

export function mapWinnerShowToEvent(session: WinnerShowSession): WinnerShowEvent {
    return {
        phase: session.phase,
        activePlacement: session.activePlacement,
        revision: session.revision,
    };
}
