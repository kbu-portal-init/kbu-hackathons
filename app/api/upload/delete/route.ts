import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin, requireApprovedTeam, requireOrganizerOrAdmin } from "@/lib/auth/guards";
import { deleteObjectSchema } from "@/lib/contracts/storage";
import prisma from "@/lib/prisma";
import { R2_PUBLIC_URL } from "@/lib/r2";
import { deleteObject } from "@/lib/services/storage";
import { verifyManagementUploadDeleteToken } from "@/lib/services/upload-delete-token";
import { toFieldErrors } from "@/lib/validation/zod";

const deleteRequestSchema = deleteObjectSchema
    .extend({
        teamId: z.string().trim().min(1).optional(),
        memberId: z.string().trim().min(1).optional(),
        deleteToken: z.string().max(128).optional(),
    })
    .superRefine((data, context) => {
        if (data.teamId && !data.memberId && !data.key.startsWith("uploads/team-photos/")) {
            context.addIssue({
                code: "custom",
                message: "Team ID and member ID must be provided together",
                path: ["teamId"],
            });
        }
    });

async function getUploadOwner(key: string) {
    try {
        if (key.startsWith("uploads/admins/")) {
            return `admins/${(await requireAdmin()).user.id}`;
        }

        if (key.startsWith("uploads/organizers/")) {
            return `organizers/${(await requireOrganizerOrAdmin()).user.id}`;
        }

        if (key.startsWith("uploads/events/")) {
            await requireOrganizerOrAdmin();
            return "events";
        }

        if (key.startsWith("uploads/announcements/")) {
            await requireOrganizerOrAdmin();
            return "announcements";
        }

        if (key.startsWith("uploads/winners/")) {
            await requireOrganizerOrAdmin();
            return "winners";
        }

        if (key.startsWith("uploads/team-photos/")) {
            await requireOrganizerOrAdmin();
            return "team-photos";
        }

        if (key.startsWith("uploads/gallery/")) {
            await requireOrganizerOrAdmin();
            return "gallery";
        }

        const teamGalleryMatch = /^uploads\/([^/]+)\/gallery\//.exec(key);
        if (teamGalleryMatch) {
            const { team } = await requireApprovedTeam();
            return team.id === teamGalleryMatch[1] ? team.id : null;
        }

        return (await requireApprovedTeam()).team.id;
    } catch {
        return null;
    }
}

async function getManagementMemberUploadOwner(teamId: string) {
    try {
        await requireOrganizerOrAdmin();
        const team = await prisma.team.findUnique({
            where: { id: teamId },
            select: { id: true },
        });
        return team?.id ?? null;
    } catch {
        return null;
    }
}

export async function POST(request: NextRequest) {
    let body: unknown;

    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = deleteRequestSchema.safeParse(body);

    if (!parsed.success) {
        return NextResponse.json(
            { error: "Validation failed", fieldErrors: toFieldErrors(parsed.error) },
            { status: 400 },
        );
    }

    const { key, teamId, memberId, deleteToken } = parsed.data;

    let owner: string | null;

    if (teamId && !memberId) {
        try {
            await requireOrganizerOrAdmin();
        } catch {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
        if (!key.startsWith(`uploads/team-photos/${teamId}/`)) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
        owner = "team-photos";
    } else if (teamId && memberId) {
        owner = await getManagementMemberUploadOwner(teamId);

        if (!owner) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        if (!key.startsWith(`uploads/${owner}/`)) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        if (!verifyManagementUploadDeleteToken(deleteToken, { key, teamId: owner, memberId })) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
    } else {
        owner = await getUploadOwner(key);

        if (!owner) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
    }

    if (key.startsWith("uploads/team-photos/") || key.startsWith("uploads/winners/")) {
        const referenced = await prisma.team.findFirst({
            where: { teamImageUrl: `${R2_PUBLIC_URL}/${key}` },
            select: { id: true },
        });
        if (referenced) {
            return NextResponse.json({ error: "This photo is still assigned to a team." }, { status: 409 });
        }
    }

    const result = await deleteObject({ key }, owner);

    if (!result.ok) {
        return NextResponse.json({ error: result.error.message }, { status: 500 });
    }

    return NextResponse.json(result.data);
}
