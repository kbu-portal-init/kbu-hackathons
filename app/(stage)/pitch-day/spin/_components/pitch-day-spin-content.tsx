import { requireOrganizerOrAdmin } from "@/lib/auth/guards";
import { getEligiblePitchTeams, getPitchSession } from "@/lib/data/pitch-day";
import { PitchDaySpinStage } from "./pitch-day-spin-stage";

export async function PitchDaySpinContent() {
    await requireOrganizerOrAdmin();
    const [session, eligibleTeams] = await Promise.all([getPitchSession(), getEligiblePitchTeams()]);
    return <PitchDaySpinStage initialSession={session} initialEligibleTeams={eligibleTeams} />;
}
