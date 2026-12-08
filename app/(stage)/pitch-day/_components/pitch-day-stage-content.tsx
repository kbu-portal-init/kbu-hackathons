import { requireOrganizerOrAdmin } from "@/lib/auth/guards";
import { getPitchSession } from "@/lib/data/pitch-day";
import { PitchDayStage } from "./pitch-day-stage";

export async function PitchDayStageContent() {
    await requireOrganizerOrAdmin();
    return <PitchDayStage initialSession={await getPitchSession()} />;
}
