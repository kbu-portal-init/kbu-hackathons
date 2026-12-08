import { DashboardPageHeader } from "@/components/dashboard-page-header";
import { getPitchSession } from "@/lib/data/pitch-day";
import { PitchDayControl } from "./_components/pitch-day-control";

export default async function PitchDayPage() {
    const session = await getPitchSession();
    return (
        <div className="space-y-8">
            <DashboardPageHeader title="Pitch Day" description="Set the live team order for the stage." />
            <PitchDayControl initialSession={session} />
        </div>
    );
}
