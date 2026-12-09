import { JudgePresentation } from "@/app/(stage)/_components/judge-presentation";
import { listJudges } from "@/lib/data/judges";

export async function MeetTheJudgesContent() {
    return <JudgePresentation judges={await listJudges()} />;
}
