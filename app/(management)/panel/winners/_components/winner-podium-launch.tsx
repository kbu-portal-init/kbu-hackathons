import { requireOrganizerOrAdmin } from "@/lib/auth/guards";
import { getWinnerPodium } from "@/lib/data/winners";
import { WinnerPodiumLaunchButton } from "./winner-podium-launch-button";

export async function WinnerPodiumLaunch() {
    await requireOrganizerOrAdmin();
    try {
        const podium = await getWinnerPodium();
        return <WinnerPodiumLaunchButton readyCount={podium.readyCount} />;
    } catch (error) {
        console.error("[winners] podium readiness failed", error);
        return <WinnerPodiumLaunchButton readyCount={null} />;
    }
}

export function WinnerPodiumLaunchSkeleton() {
    return <WinnerPodiumLaunchButton readyCount={null} isLoading />;
}
