import { requireOrganizerOrAdmin } from "@/lib/auth/guards";
import { getEligiblePitchTeams, getPitchSession } from "@/lib/data/pitch-day";
import { PitchDaySpinStage } from "./_components/pitch-day-spin-stage";

export default async function PitchDaySpinPage() {
    await requireOrganizerOrAdmin();

    const [session, eligibleTeams] = await Promise.all([getPitchSession(), getEligiblePitchTeams()]);
    return <PitchDaySpinStage initialSession={session} initialEligibleTeams={eligibleTeams} />;
}
