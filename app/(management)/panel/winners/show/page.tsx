import { Suspense } from "react";
import { getWinnerShow } from "@/actions/management/winner-show";
import { listWinnersAction } from "@/actions/management/winners";
import { DashboardPageHeader } from "@/components/dashboard-page-header";
import { DashboardListSkeleton } from "@/components/dashboard-skeletons";
import { WinnerShowController } from "./_components/winner-show-controller";
import { WinnerShowProvider } from "./_components/winner-show-provider";

export default function WinnerShowControllerPage() {
    return (
        <main className="space-y-8">
            <DashboardPageHeader
                eyebrow="Live stage"
                title="Winner reveal controller"
                description="Coordinate the projector and move each stage-ready placement from waiting to reveal to finished."
            />
            <Suspense fallback={<DashboardListSkeleton />}>
                <WinnerShowContent />
            </Suspense>
        </main>
    );
}

async function WinnerShowContent() {
    const [showResult, winnersResult] = await Promise.all([
        getWinnerShow(),
        listWinnersAction({ page: "1", pageSize: "10", status: undefined }),
    ]);
    if (!showResult.ok) throw new Error(showResult.error.message);
    if (!winnersResult.ok) throw new Error(winnersResult.error.message);

    return (
        <WinnerShowProvider>
            <WinnerShowController initialShow={showResult.data} winners={winnersResult.data.items} />
        </WinnerShowProvider>
    );
}
