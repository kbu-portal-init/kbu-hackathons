import { requireOrganizerOrAdmin } from "@/lib/auth/guards";
import { getPitchSession } from "@/lib/data/pitch-day";
import { PitchDaySpinStage } from "./_components/pitch-day-spin-stage";

export default async function PitchDaySpinPage() {
    await requireOrganizerOrAdmin();

    return <PitchDaySpinStage initialSession={await getPitchSession()} />;
}
