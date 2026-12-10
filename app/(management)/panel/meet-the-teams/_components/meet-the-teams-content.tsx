import { TeamPresentation } from "@/components/team-presentation";
import { listPresentationTeams } from "@/lib/data/judges";

export async function MeetTheTeamsContent() {
    return <TeamPresentation teams={await listPresentationTeams()} management />;
}
