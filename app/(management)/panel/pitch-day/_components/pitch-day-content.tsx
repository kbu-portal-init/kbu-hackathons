import { requireOrganizerOrAdmin } from "@/lib/auth/guards";
import { getPitchSession } from "@/lib/data/pitch-day";
import { PitchDayControl } from "./pitch-day-control";

export async function PitchDayContent() {
    await requireOrganizerOrAdmin();
    return <PitchDayControl initialSession={await getPitchSession()} />;
}
