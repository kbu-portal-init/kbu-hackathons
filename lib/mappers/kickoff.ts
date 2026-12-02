import type { KickoffConfigDTO, KickoffStageContent, KickoffStageDTO } from "@/lib/contracts/kickoff";

export type KickoffConfigRecord = {
    id: number;
    revealAt: Date;
    headline: string;
    subtitle: string | null;
    detail: string | null;
    createdAt: Date;
    updatedAt: Date;
};

export function toKickoffConfigDTO(record: KickoffConfigRecord): KickoffConfigDTO {
    return {
        id: record.id as 1,
        revealAt: record.revealAt.toISOString(),
        headline: record.headline,
        subtitle: record.subtitle,
        detail: record.detail,
        createdAt: record.createdAt.toISOString(),
        updatedAt: record.updatedAt.toISOString(),
    };
}

/** Strips unrevealed content: the stage API must never leak it before revealAt. */
export function toKickoffStageDTO(record: KickoffConfigRecord, now = new Date()): KickoffStageDTO {
    const revealed = record.revealAt <= now;
    const content: KickoffStageContent | null = revealed
        ? { headline: record.headline, subtitle: record.subtitle, detail: record.detail }
        : null;
    return { revealAt: record.revealAt.toISOString(), revealed, content };
}
