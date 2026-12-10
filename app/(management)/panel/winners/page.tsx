import Link from "next/link";
import { Suspense } from "react";
import { listWinnerSubmissionOptionsAction, listWinnersAction } from "@/actions/management/winners";
import { DashboardPageHeader } from "@/components/dashboard-page-header";
import { DashboardListSkeleton } from "@/components/dashboard-skeletons";
import { WinnerManagement } from "./_components/winner-management";

type WinnersQuery = { page?: string; pageSize?: string; status?: string };

export default function PanelWinnersPage({ searchParams }: { searchParams: Promise<WinnersQuery> }) {
    return (
        <main className="space-y-8">
            <DashboardPageHeader
                title="Winners"
                description="Prepare winners for the protected reveal and publish them to the homepage when ready."
                actions={
                    <Link
                        href="/panel/winners/show"
                        className="inline-flex min-h-12 items-center justify-center border-2 border-border bg-accent px-6 font-display text-base font-semibold text-accent-foreground transition-colors hover:bg-foreground hover:text-background"
                    >
                        Open reveal controller
                    </Link>
                }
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
    const [winnersResult, submissionsResult] = await Promise.all([
        listWinnersAction({ page: page ?? "1", pageSize: pageSize ?? "10", status }),
        listWinnerSubmissionOptionsAction(),
    ]);
    if (!winnersResult.ok) throw new Error(winnersResult.error.message);
    if (!submissionsResult.ok) throw new Error(submissionsResult.error.message);
    return (
        <WinnerManagement
            items={winnersResult.data.items}
            meta={winnersResult.data.meta}
            submissions={submissionsResult.data}
            initialStatus={status}
        />
    );
}
