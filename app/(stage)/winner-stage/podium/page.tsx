import { Suspense } from "react";
import { WinnerPresentationShell } from "@/components/winner-presentation";
import { requireOrganizerOrAdmin } from "@/lib/auth/guards";
import { WinnerPodiumContent } from "./_components/winner-podium-content";
import { WinnerPodiumSkeleton } from "./_components/winner-podium-screen";

export default async function WinnerPodiumPage() {
    await requireOrganizerOrAdmin();

    return (
        <WinnerPresentationShell centered>
            <Suspense fallback={<WinnerPodiumSkeleton />}>
                <WinnerPodiumContent />
            </Suspense>
        </WinnerPresentationShell>
    );
}
