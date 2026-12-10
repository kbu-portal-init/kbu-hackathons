import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { type NextRequest, NextResponse } from "next/server";
import { requireApprovedTeam, requireOrganizerOrAdmin } from "@/lib/auth/guards";
import {
    GALLERY_UPLOAD_CONTENT_TYPE,
    type GalleryUploadCategory,
    galleryPresignRequestSchema,
} from "@/lib/contracts/gallery-upload";
import { isR2Configured, R2_BUCKET, R2_PUBLIC_URL, r2 } from "@/lib/r2";
import { toFieldErrors } from "@/lib/validation/zod";

const PRESIGNED_URL_TTL_SECONDS = 10 * 60;

async function getGalleryUploadPrefix(category: GalleryUploadCategory): Promise<string | null> {
    try {
        if (category === "gallery-image") {
            await requireOrganizerOrAdmin();
            return "uploads/gallery/pending";
        }

        const { team } = await requireApprovedTeam();
        return `uploads/${team.id}/gallery/pending`;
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

    const parsed = galleryPresignRequestSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            { error: "Validation failed", fieldErrors: toFieldErrors(parsed.error) },
            { status: 400 },
        );
    }

    if (!isR2Configured() || !r2 || !R2_BUCKET || !R2_PUBLIC_URL) {
        return NextResponse.json({ error: "Storage not configured" }, { status: 500 });
    }

    const storageClient = r2;
    const bucket = R2_BUCKET;
    const publicUrl = R2_PUBLIC_URL;

    const prefix = await getGalleryUploadPrefix(parsed.data.category);
    if (!prefix) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const uploads = await Promise.all(
            parsed.data.files.map(async () => {
                const key = `${prefix}/${crypto.randomUUID()}.webp`;
                const uploadUrl = await getSignedUrl(
                    storageClient,
                    new PutObjectCommand({
                        Bucket: bucket,
                        Key: key,
                        ContentType: GALLERY_UPLOAD_CONTENT_TYPE,
                    }),
                    { expiresIn: PRESIGNED_URL_TTL_SECONDS },
                );

                return {
                    key,
                    uploadUrl,
                    publicUrl: `${publicUrl}/${key}`,
                    contentType: GALLERY_UPLOAD_CONTENT_TYPE,
                };
            }),
        );

        return NextResponse.json({ uploads });
    } catch (error) {
        console.error("Gallery presign error:", error);
        return NextResponse.json({ error: "Could not prepare gallery uploads" }, { status: 500 });
    }
}
