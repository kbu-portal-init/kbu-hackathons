import { Suspense } from "react";
import { requireOrganizerOrAdmin } from "@/lib/auth/guards";
import { MeetTheJudgesContent } from "./_components/meet-the-judges-content";

export default async function MeetTheJudgesStagePage() {
    await requireOrganizerOrAdmin();
    return (
        <Suspense fallback={<p className="p-8">Loading judges...</p>}>
            <MeetTheJudgesContent />
        </Suspense>
    );
}
