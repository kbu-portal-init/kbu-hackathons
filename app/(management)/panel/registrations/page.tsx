import { Suspense } from "react";
import {
    getRegistrationProgramCounts,
    getRegistrationStatusCounts,
    listRegistrationRequests,
} from "@/actions/management/registrations";
import { DashboardPageHeader } from "@/components/dashboard-page-header";
import { DashboardListSkeleton } from "@/components/dashboard-skeletons";
import { getEventSettings } from "@/lib/data/event-settings";
import { countApprovedTeams } from "@/lib/data/registrations";
import { PanelListSkeleton } from "@/components/dashboard-skeletons";
import type { EducationProgram } from "@/lib/contracts/registration";
import { RegistrationManagement } from "./_components/registration-management";

const VALID_STATUSES = new Set(["PENDING", "APPROVED", "REJECTED"]);
const VALID_PROGRAMS = new Set(["THAI_PROGRAM", "INTERNATIONAL_PROGRAM"]);

export default function PanelRegistrationsPage({
    searchParams,
}: {
    searchParams: Promise<{ status?: string; page?: string; program?: string }>;
}) {
    return (
        <main className="space-y-8">
            <DashboardPageHeader
                title="Registrations"
                description="Review team applications and manage approval decisions."
            />
            <Suspense fallback={<PanelListSkeleton statusCount={4} showExport />}>
                {searchParams.then(({ status, page, program }) => (
                    <RegistrationListContent status={status} page={page} program={program} />
                ))}
            </Suspense>
        </main>
    );
}

async function RegistrationListContent({ status, page }: { status?: string; page?: string }) {
    const validStatuses = ["PENDING", "APPROVED", "REJECTED", "WITHDRAWN"] as const;
    const typedStatus = validStatuses.find((value) => value === status);

    const [result, settings] = await Promise.all([
        listRegistrationRequests({
            status: typedStatus,
            page: page ? Number(page) : 1,
            pageSize: 20,
        }),
        getEventSettings(),
async function RegistrationListContent({
    status,
    page,
    program,
}: {
    status?: string;
    page?: string;
    program?: string;
}) {
    const typedStatus = VALID_STATUSES.has(status ?? "") ? (status as "PENDING" | "APPROVED" | "REJECTED") : undefined;
    const typedProgram = VALID_PROGRAMS.has(program ?? "") ? (program as EducationProgram) : undefined;

    const [result, countsResult, statusCountsResult] = await Promise.all([
        listRegistrationRequests({
            status: typedStatus,
            program: typedProgram,
            page: page ? Number(page) : 1,
            pageSize: 20,
        }),
        getRegistrationProgramCounts({ status: typedStatus }),
        getRegistrationStatusCounts({ program: typedProgram }),
    ]);

    if (!result.ok || !countsResult.ok || !statusCountsResult.ok) {
        return (
            <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
                Failed to load registrations.
            </div>
        );
    }

    let creationConfig = null;

    if (settings) {
        const [thaiApproved, internationalApproved] = await Promise.all([
            countApprovedTeams("THAI_PROGRAM"),
            countApprovedTeams("INTERNATIONAL_PROGRAM"),
        ]);

        creationConfig = {
            minTeamSize: settings.minTeamSize,
            maxTeamSize: settings.maxTeamSize,
            programSlots: [
                {
                    program: "THAI_PROGRAM" as const,
                    remaining: Math.max(0, settings.maxThaiTeams - thaiApproved),
                    limit: settings.maxThaiTeams,
                },
                {
                    program: "INTERNATIONAL_PROGRAM" as const,
                    remaining: Math.max(0, settings.maxInternationalTeams - internationalApproved),
                    limit: settings.maxInternationalTeams,
                },
            ],
        };
    }

    return (
        <RegistrationManagement
            items={result.data.items}
            meta={result.data.meta}
            status={typedStatus}
            creationConfig={creationConfig}
            program={typedProgram}
            counts={countsResult.data}
            statusCounts={statusCountsResult.data}
        />
    );
}
