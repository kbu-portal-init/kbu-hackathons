import { requireOrganizerOrAdmin } from "@/lib/auth/guards";
import { getPitchSession } from "@/lib/data/pitch-day";
import { PitchDayStage } from "./_components/pitch-day-stage";

export default async function PitchDayStagePage() {
    await requireOrganizerOrAdmin();
    return <PitchDayStage initialSession={await getPitchSession()} />;
}
