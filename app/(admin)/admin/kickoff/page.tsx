import { Suspense } from "react";
import { DashboardPageHeader } from "@/components/dashboard-page-header";
import { DashboardFormSkeleton } from "@/components/dashboard-skeletons";
import { requireAdmin } from "@/lib/auth/guards";
import { getKickoffConfig } from "@/lib/data/kickoff";
import { KickoffForm } from "./_components/kickoff-form";

export default async function AdminKickoffPage() {
    await requireAdmin();

    return (
        <main className="space-y-8">
            <DashboardPageHeader
                title="Kickoff reveal"
                description="Schedule the public countdown reveal and edit the stage content."
            />
            <Suspense fallback={<DashboardFormSkeleton />}>
                <KickoffContent />
            </Suspense>
        </main>
    );
}

async function KickoffContent() {
    const config = await getKickoffConfig();
    return <KickoffForm key={config?.updatedAt} config={config} />;
}
