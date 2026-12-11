import type { PublicWinnerDTO } from "@/lib/contracts/winners";
import { WinnerStagePreviewScreen } from "./winner-stage-screen";

export function WinnerPreviewScreen({ winner }: { winner: PublicWinnerDTO }) {
    return <WinnerStagePreviewScreen placement={winner.placement} winner={winner} />;
}
