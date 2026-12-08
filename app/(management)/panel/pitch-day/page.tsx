import { Suspense } from "react";
import { DashboardPageHeader } from "@/components/dashboard-page-header";
import { PitchDayContent } from "./_components/pitch-day-content";

export default function PitchDayPage() {
    return (
        <div className="space-y-8">
            <DashboardPageHeader title="Pitch Day" description="Set the live team order for the stage." />
            <Suspense fallback={<p role="status">Loading pitch order...</p>}>
                <PitchDayContent />
            </Suspense>
        </div>
    );
}
