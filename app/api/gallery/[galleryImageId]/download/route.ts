import { NextResponse } from "next/server";
import { getGalleryImageForDownload } from "@/lib/data/gallery";

export async function GET(_request: Request, { params }: { params: Promise<{ galleryImageId: string }> }) {
    const { galleryImageId } = await params;
    const image = await getGalleryImageForDownload(galleryImageId);

    if (!image) {
        return NextResponse.json({ error: "Gallery image not found" }, { status: 404 });
    }

    const response = await fetch(image.imageUrl);
    if (!response.ok) {
        return NextResponse.json({ error: "Gallery image unavailable" }, { status: 502 });
    }

    return new NextResponse(await response.arrayBuffer(), {
        headers: {
            "Content-Type": response.headers.get("content-type") ?? "image/webp",
            "Content-Disposition": `attachment; filename="kbu-gallery-${image.id}.webp"`,
            "Cache-Control": "public, max-age=3600",
        },
    });
}
