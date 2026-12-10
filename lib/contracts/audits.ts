import { z } from "zod";
import type { PageInput } from "@/lib/contracts/common";

export const auditActions = [
    "ACCOUNT_BANNED",
    "ACCOUNT_UNBANNED",
    "EMAIL_SENT",
    "EMAIL_SEND_FAILED",
    "EVENT_SETTINGS_UPSERTED",
    "ORGANIZER_ACCOUNT_CREATED",
    "STUDENT_EMAIL_VERIFICATION",
    "WINNER_CREATED",
    "WINNER_UPDATED",
    "WINNER_PUBLISHED",
    "WINNER_ARCHIVED",
    "WINNER_UNARCHIVED",
    "WINNER_DELETED",
    "WINNER_STAGE_READY",
    "WINNER_HOME_PUBLISHED",
    "WINNER_HOME_UNPUBLISHED",
    "WINNER_SHOW_IDLE",
    "WINNER_SHOW_OPEN",
    "WINNER_SHOW_REVEAL",
    "WINNER_SHOW_FINISHED",
    "WINNER_SHOW_AUTO_RESET",
] as const;

export type AuditAction = (typeof auditActions)[number];

export type AuditLogListItem = {
    id: string;
    actor: { id: string; name: string; email: string; role: string } | null;
    action: string;
    targetType: string;
    targetId: string;
    details: unknown;
    createdAt: string;
};

export const listAuditLogsSchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
    userId: z.string().trim().optional(),
    userKind: z.enum(["user", "teamMember"]).optional(),
    action: z.enum(auditActions).optional(),
});

export type ListAuditLogsInput = z.infer<typeof listAuditLogsSchema> & PageInput;
export const deleteAuditLogSchema = z.object({ id: z.string().min(1) });
export type DeleteAuditLogInput = z.infer<typeof deleteAuditLogSchema>;
export type DeleteAuditLogData = { id: string };
