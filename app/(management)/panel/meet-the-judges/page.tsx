import { Suspense } from "react";
import { DashboardPageHeader } from "@/components/dashboard-page-header";
import { listJudges } from "@/lib/data/judges";
import { JudgeManagement } from "./_components/judge-management";

export default function MeetTheJudgesPage() {
    return (
        <main className="space-y-8">
            <DashboardPageHeader title="Meet the judges" description="Manage the people evaluating this hackathon." />
            <Suspense fallback={<p role="status">Loading judges...</p>}>
                <JudgeContent />
            </Suspense>
        </main>
    );
}

async function JudgeContent() {
    return <JudgeManagement judges={await listJudges()} />;
}
