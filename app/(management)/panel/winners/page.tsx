import { Suspense } from "react";
import { listWinnersAction } from "@/actions/management/winners";
import { DashboardPageHeader } from "@/components/dashboard-page-header";
import { DashboardListSkeleton } from "@/components/dashboard-skeletons";
import { WinnerManagement } from "./_components/winner-management";

type WinnersQuery = { page?: string; pageSize?: string; status?: string };

export default function PanelWinnersPage({ searchParams }: { searchParams: Promise<WinnersQuery> }) {
    return (
        <main className="space-y-8">
            <DashboardPageHeader
                title="Winners"
                description="Create, publish, and manage the public winner showcase."
            />
            <Suspense fallback={<DashboardListSkeleton />}>
                {searchParams.then(({ page, pageSize, status }) => (
                    <WinnerContent page={page} pageSize={pageSize} status={status} />
                ))}
            </Suspense>
        </main>
    );
}

async function WinnerContent({ page, pageSize, status }: WinnersQuery) {
    const result = await listWinnersAction({ page: page ?? "1", pageSize: pageSize ?? "10", status });
    if (!result.ok) throw new Error(result.error.message);
    return <WinnerManagement items={result.data.items} meta={result.data.meta} />;
}
