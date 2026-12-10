import { listJudges } from "@/lib/data/judges";
import { JudgeManagement } from "./judge-management";

export async function MeetTheJudgesContent() {
    return <JudgeManagement judges={await listJudges()} />;
}
