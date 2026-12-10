import { NextResponse } from "next/server";
import { publicGalleryQuerySchema } from "@/lib/contracts/gallery";
import { ExpiredGalleryCursorError, getPublicGallery, InvalidGalleryCursorError } from "@/lib/data/gallery";

export async function GET(request: Request) {
    const url = new URL(request.url);
    const parsed = publicGalleryQuerySchema.safeParse({
        cursor: url.searchParams.get("cursor") ?? undefined,
        limit: url.searchParams.get("limit") ?? undefined,
    });

    if (!parsed.success) {
        return NextResponse.json({ error: "Invalid gallery pagination request" }, { status: 400 });
    }

    try {
        const gallery = await getPublicGallery(parsed.data);
        return NextResponse.json(
            {
                items: gallery.items,
                nextCursor: gallery.nextCursor,
                hasMore: gallery.hasMore,
            },
            { headers: { "Cache-Control": "no-store" } },
        );
    } catch (error) {
        if (error instanceof ExpiredGalleryCursorError) {
            return NextResponse.json({ error: "GALLERY_CURSOR_EXPIRED" }, { status: 409 });
        }
        if (error instanceof InvalidGalleryCursorError) {
            return NextResponse.json({ error: "Invalid gallery cursor" }, { status: 400 });
        }
        throw error;
    }
}
