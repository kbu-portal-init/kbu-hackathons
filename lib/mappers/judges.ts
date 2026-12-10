import type { JudgeDTO } from "@/lib/contracts/judges";

type JudgeRecord = {
    id: string;
    name: string;
    position: string;
    organization: string;
    imageUrl: string | null;
    sortOrder: number;
};

export function toJudgeDTO(record: JudgeRecord): JudgeDTO {
    return {
        id: record.id,
        name: record.name,
        position: record.position,
        organization: record.organization,
        imageUrl: record.imageUrl,
        sortOrder: record.sortOrder,
    };
}
