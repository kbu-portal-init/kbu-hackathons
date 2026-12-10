import { Suspense } from "react";
import { getLocale } from "@/lib/i18n/server";
import { GalleryContent, GallerySkeleton } from "./_components/gallery-content";

export default function GalleryPage() {
    return (
        <Suspense fallback={<GallerySkeleton />}>
            <GalleryPageContent />
        </Suspense>
    );
}

async function GalleryPageContent() {
    const locale = await getLocale();
    return <GalleryContent locale={locale} />;
}
