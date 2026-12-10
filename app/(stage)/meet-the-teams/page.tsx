import { Suspense } from "react";
import { requireOrganizerOrAdmin } from "@/lib/auth/guards";
import { MeetTheTeamsContent } from "./_components/meet-the-teams-content";

export default async function MeetTheTeamsStagePage() {
    await requireOrganizerOrAdmin();
    return (
        <Suspense fallback={<p className="p-8">Loading teams...</p>}>
            <MeetTheTeamsContent />
        </Suspense>
    );
}
