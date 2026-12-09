import Link from "next/link";
import { Suspense } from "react";
import { DashboardPageHeader } from "@/components/dashboard-page-header";
import { Button } from "@/components/ui/button";
import { MeetTheTeamsContent } from "./_components/meet-the-teams-content";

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
                <MeetTheTeamsContent />
            </Suspense>
        </main>
    );
}
