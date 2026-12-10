import { Suspense } from "react";
import { GalleryContent, GallerySkeleton } from "./_components/gallery-content";

export default function GalleryPage() {
    return (
        <Suspense fallback={<GallerySkeleton />}>
            <GalleryContent />
        </Suspense>
    );
}
