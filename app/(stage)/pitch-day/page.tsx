import { Suspense } from "react";
import { PitchDayStageContent } from "./_components/pitch-day-stage-content";

export default function PitchDayStagePage() {
    return (
        <Suspense
            fallback={
                <p role="status" className="p-8">
                    Loading pitch stage...
                </p>
            }
        >
            <PitchDayStageContent />
        </Suspense>
    );
}
