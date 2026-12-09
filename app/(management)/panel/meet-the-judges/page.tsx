import { Suspense } from "react";
import { DashboardPageHeader } from "@/components/dashboard-page-header";
import { MeetTheJudgesContent } from "./_components/meet-the-judges-content";

export default function MeetTheJudgesPage() {
    return (
        <main className="space-y-8">
            <DashboardPageHeader title="Meet the judges" description="Manage the people evaluating this hackathon." />
            <Suspense fallback={<p role="status">Loading judges...</p>}>
                <MeetTheJudgesContent />
            </Suspense>
        </main>
    );
}
