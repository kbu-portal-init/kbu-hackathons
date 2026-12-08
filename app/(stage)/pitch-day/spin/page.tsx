import { Suspense } from "react";
import { PitchDaySpinContent } from "./_components/pitch-day-spin-content";

export default function PitchDaySpinPage() {
    return (
        <Suspense
            fallback={
                <p role="status" className="p-8">
                    Loading live draw...
                </p>
            }
        >
            <PitchDaySpinContent />
        </Suspense>
    );
}
