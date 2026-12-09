import { Suspense } from "react";
import { listPresentationTeams } from "@/lib/data/judges";
import { TeamPresentation } from "../_components/team-presentation";
export default function MeetTheTeamsStagePage() {
    return (
        <Suspense fallback={<p className="p-8">Loading teams...</p>}>
            <TeamContent />
        </Suspense>
    );
}
async function TeamContent() {
    return <TeamPresentation teams={await listPresentationTeams()} />;
}
