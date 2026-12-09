import Link from "next/link";
import { Suspense } from "react";
import { TeamPresentation } from "@/app/(stage)/_components/team-presentation";
import { DashboardPageHeader } from "@/components/dashboard-page-header";
import { Button } from "@/components/ui/button";
import { listPresentationTeams } from "@/lib/data/judges";

export default function MeetTheTeamsPage() {
    return (
        <main className="space-y-8">
            <DashboardPageHeader
                title="Meet the teams"
                description="Preview approved teams on the event screen."
                actions={
                    <Button
                        nativeButton={false}
                        variant="outline"
                        render={<Link href="/meet-the-teams" target="_blank" rel="noreferrer" />}
                    >
                        Open presentation
                    </Button>
                }
            />
            <Suspense fallback={<p role="status">Loading teams...</p>}>
                <TeamContent />
            </Suspense>
        </main>
    );
}
async function TeamContent() {
    return <TeamPresentation teams={await listPresentationTeams()} management />;
}
