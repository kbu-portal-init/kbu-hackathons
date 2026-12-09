import { Suspense } from "react";
import { listJudges } from "@/lib/data/judges";
import { JudgePresentation } from "../_components/judge-presentation";
export default function MeetTheJudgesStagePage() {
    return (
        <Suspense fallback={<p className="p-8">Loading judges...</p>}>
            <JudgeContent />
        </Suspense>
    );
}
async function JudgeContent() {
    return <JudgePresentation judges={await listJudges()} />;
}
