import { getPublicGallery } from "@/lib/data/gallery";
import { getMessages } from "@/lib/i18n/messages";
import { getLocale } from "@/lib/i18n/server";
import { GalleryExperience } from "./gallery-experience";

export async function GalleryContent() {
    const locale = await getLocale();
    const [gallery, t] = await Promise.all([getPublicGallery(), Promise.resolve(getMessages(locale))]);

    return (
        <GalleryExperience
            images={gallery.items}
            initialNextCursor={gallery.nextCursor}
            initialHasMore={gallery.hasMore}
            isEnabled={gallery.settings.isEnabled}
            copy={t.gallery}
        />
    );
}

export function GallerySkeleton() {
    return (
        <main className="bg-background px-5 py-16 sm:px-8 sm:py-24" aria-busy="true">
            <div className="mx-auto max-w-6xl animate-pulse space-y-12">
                <div className="h-16 max-w-md bg-muted" />
                <div className="columns-1 gap-3 sm:columns-2 lg:columns-3">
                    <div className="mb-3 h-96 break-inside-avoid bg-muted" />
                    <div className="mb-3 h-64 break-inside-avoid bg-muted" />
                    <div className="mb-3 h-80 break-inside-avoid bg-muted" />
                    <div className="mb-3 h-72 break-inside-avoid bg-muted" />
                    <div className="mb-3 h-96 break-inside-avoid bg-muted" />
                </div>
            </div>
        </main>
    );
}
