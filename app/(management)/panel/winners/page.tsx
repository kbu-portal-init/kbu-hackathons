import Link from "next/link";
import { Suspense } from "react";
import { listWinnerSubmissionOptionsAction, listWinnersAction } from "@/actions/management/winners";
import { DashboardPageHeader } from "@/components/dashboard-page-header";
import { DashboardListSkeleton } from "@/components/dashboard-skeletons";
import { buttonVariants } from "@/components/ui/button";
import { winnerPresentationLinks } from "@/lib/navigation";
import { WinnerManagement } from "./_components/winner-management";
import { WinnerPodiumLaunch, WinnerPodiumLaunchSkeleton } from "./_components/winner-podium-launch";

type WinnersQuery = { page?: string; pageSize?: string; status?: string };

export default function PanelWinnersPage({ searchParams }: { searchParams: Promise<WinnersQuery> }) {
    return (
        <main className="space-y-8">
            <DashboardPageHeader
                title="Winners"
                description="Prepare winners for the protected reveal and publish them to the homepage when ready."
                actions={
                    <div className="flex w-full flex-col gap-3 sm:w-auto sm:shrink-0 xl:flex-row xl:items-start">
                        <Link
                            href={winnerPresentationLinks.controller}
                            className={buttonVariants({
                                variant: "accent",
                                size: "lg",
                                className: "focus-visible:outline-solid",
                            })}
                        >
                            Open reveal controller
                        </Link>
                        <Suspense fallback={<WinnerPodiumLaunchSkeleton />}>
                            <WinnerPodiumLaunch />
                        </Suspense>
                    </div>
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
