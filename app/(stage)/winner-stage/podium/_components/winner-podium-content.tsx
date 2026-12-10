import { getWinnerPodium } from "@/lib/data/winners";
import { WinnerPodiumScreen } from "./winner-podium-screen";

export async function WinnerPodiumContent() {
    return <WinnerPodiumScreen podium={await getWinnerPodium()} />;
}
