import { Suspense } from "react";
import { getTeamProgramCounts, getTeamStatusCounts, listTeams } from "@/actions/management/teams";
import { DashboardPageHeader } from "@/components/dashboard-page-header";
import { PanelListSkeleton } from "@/components/dashboard-skeletons";
import type { EducationProgram } from "@/lib/contracts/registration";
import { TeamManagement } from "./_components/team-management";

const VALID_STATUSES = new Set(["ACTIVE", "BANNED"]);
const VALID_PROGRAMS = new Set(["THAI_PROGRAM", "INTERNATIONAL_PROGRAM"]);

export default function PanelTeamsPage({
    searchParams,
}: {
    searchParams: Promise<{ page?: string; status?: string; program?: string }>;
}) {
    return (
        <main className="space-y-8">
            <DashboardPageHeader title="All teams" description="Browse approved teams and monitor their submissions." />
            <Suspense fallback={<PanelListSkeleton statusCount={3} />}>
                {searchParams.then(({ page, status, program }) => (
                    <TeamListContent page={page} status={status} program={program} />
                ))}
            </Suspense>
        </main>
    );
}

async function TeamListContent({ page, status, program }: { page?: string; status?: string; program?: string }) {
    const typedStatus = VALID_STATUSES.has(status ?? "") ? (status as "ACTIVE" | "BANNED") : undefined;
    const typedProgram = VALID_PROGRAMS.has(program ?? "") ? (program as EducationProgram) : undefined;

    const [result, programCountsResult, statusCountsResult] = await Promise.all([
        listTeams({ page: page ? Number(page) : 1, pageSize: 20, status: typedStatus, program: typedProgram }),
        getTeamProgramCounts({ status: typedStatus }),
        getTeamStatusCounts({ program: typedProgram }),
    ]);

    if (!result.ok || !programCountsResult.ok || !statusCountsResult.ok) {
        return (
            <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
                Failed to load teams.
            </div>
        );
    }

    return (
        <TeamManagement
            items={result.data.items}
            meta={result.data.meta}
            status={typedStatus}
            program={typedProgram}
            counts={programCountsResult.data}
            statusCounts={statusCountsResult.data}
        />
    );
}
