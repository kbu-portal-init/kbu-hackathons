import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { type NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { requireApprovedTeam, requireOrganizerOrAdmin } from "@/lib/auth/guards";
import { type GalleryUploadCategory, galleryFinalizeRequestSchema } from "@/lib/contracts/gallery-upload";
import { MAX_IMAGE_SIZE } from "@/lib/contracts/storage";
import { isR2Configured, R2_BUCKET, R2_PUBLIC_URL, r2 } from "@/lib/r2";
import { createManagementGalleryImage, submitTeamGalleryImage } from "@/lib/services/gallery";
import { toFieldErrors } from "@/lib/validation/zod";

const MAX_IMAGE_DIMENSION = 1600;

type FinalizeContext = {
    actorId: string;
    teamId: string | null;
    pendingPrefix: string;
};

type FinalizeResult = {
    key: string;
    ok: boolean;
    image?: unknown;
    error?: string;
};

async function getFinalizeContext(category: GalleryUploadCategory): Promise<FinalizeContext | null> {
    try {
        if (category === "gallery-image") {
            const session = await requireOrganizerOrAdmin();
            return {
                actorId: session.user.id,
                teamId: null,
                pendingPrefix: "uploads/gallery/pending",
            };
        }

        const { team, user } = await requireApprovedTeam();
        return {
            actorId: user.id,
            teamId: team.id,
            pendingPrefix: `uploads/${team.id}/gallery/pending`,
        };
    } catch {
        return null;
    }
}

function isPendingGalleryKey(key: string, pendingPrefix: string): boolean {
    if (!key.startsWith(`${pendingPrefix}/`)) return false;
    return /^[a-f0-9-]+\.webp$/i.test(key.slice(pendingPrefix.length + 1));
}

async function removePendingObject(key: string) {
    if (!r2 || !R2_BUCKET) return;

    try {
        await r2.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: key }));
    } catch (error) {
        console.error("Gallery pending object cleanup error:", error);
    }
}

async function finalizeOne(key: string, context: FinalizeContext): Promise<FinalizeResult> {
    if (!isPendingGalleryKey(key, context.pendingPrefix)) {
        return { key, ok: false, error: "Invalid gallery upload key" };
    }

    try {
        const head = await r2?.send(new HeadObjectCommand({ Bucket: R2_BUCKET, Key: key }));
        const size = head?.ContentLength ?? 0;

        if (head?.ContentType !== "image/webp" || size < 1 || size > MAX_IMAGE_SIZE) {
            await removePendingObject(key);
            return { key, ok: false, error: "The uploaded image is invalid or too large" };
        }

        const object = await r2?.send(new GetObjectCommand({ Bucket: R2_BUCKET, Key: key }));
        if (!object?.Body) {
            await removePendingObject(key);
            return { key, ok: false, error: "The uploaded image could not be read" };
        }

        const metadata = await sharp(Buffer.from(await object.Body.transformToByteArray()), {
            animated: true,
        }).metadata();
        if (
            metadata.format !== "webp" ||
            !metadata.width ||
            !metadata.height ||
            metadata.width > MAX_IMAGE_DIMENSION ||
            metadata.height > MAX_IMAGE_DIMENSION ||
            (metadata.pages ?? 1) > 1
        ) {
            await removePendingObject(key);
            return { key, ok: false, error: "The uploaded image is invalid or animated" };
        }

        const imageUrl = `${R2_PUBLIC_URL}/${key}`;
        const result = context.teamId
            ? await submitTeamGalleryImage({ imageUrl, imageKey: key }, context.actorId, context.teamId)
            : await createManagementGalleryImage({ imageUrl, imageKey: key }, context.actorId);

        if (!result.ok) {
            await removePendingObject(key);
            return { key, ok: false, error: result.error.message };
        }

        return { key, ok: true, image: result.data };
    } catch (error) {
        await removePendingObject(key);
        console.error("Gallery finalize error:", error);
        return { key, ok: false, error: "Could not finalize this gallery image" };
    }
}

export async function POST(request: NextRequest) {
    let body: unknown;

    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = galleryFinalizeRequestSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            { error: "Validation failed", fieldErrors: toFieldErrors(parsed.error) },
            { status: 400 },
        );
    }

    if (!isR2Configured() || !r2 || !R2_BUCKET || !R2_PUBLIC_URL) {
        return NextResponse.json({ error: "Storage not configured" }, { status: 500 });
    }

    const context = await getFinalizeContext(parsed.data.category);
    if (!context) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const results = await Promise.all(parsed.data.keys.map((key) => finalizeOne(key, context)));
    const succeeded = results.filter((result) => result.ok).length;

    return NextResponse.json({
        results,
        succeeded,
        failed: results.length - succeeded,
    });
}
