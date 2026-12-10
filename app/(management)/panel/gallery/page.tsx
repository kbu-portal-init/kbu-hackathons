import { Suspense } from "react";
import { DashboardPageHeader } from "@/components/dashboard-page-header";
import { DashboardListSkeleton } from "@/components/dashboard-skeletons";
import { GalleryPageContent } from "./_components/gallery-page-content";

type GalleryQuery = {
    status?: string;
    page?: string;
};

export default function PanelGalleryPage({ searchParams }: { searchParams: Promise<GalleryQuery> }) {
    return (
        <main className="space-y-8">
            <DashboardPageHeader
                title="Gallery"
                description="Control public visibility, add official images, and review team submissions."
            />
            <Suspense fallback={<DashboardListSkeleton />}>
                {searchParams.then(({ status, page }) => (
                    <GalleryPageContent status={status} page={page} />
                ))}
            </Suspense>
        </main>
    );
}
