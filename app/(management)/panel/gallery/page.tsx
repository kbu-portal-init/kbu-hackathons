import { Suspense } from "react";
import { listGalleryImages } from "@/actions/management/gallery";
import { DashboardPageHeader } from "@/components/dashboard-page-header";
import { DashboardListSkeleton } from "@/components/dashboard-skeletons";
import type { GalleryImageStatus } from "@/lib/contracts/gallery";
import { getGallerySettings } from "@/lib/data/gallery";
import { GalleryManagementContent } from "./_components/gallery-management-content";

type GalleryQuery = {
    status?: string;
};

export default function PanelGalleryPage({ searchParams }: { searchParams: Promise<GalleryQuery> }) {
    return (
        <main className="space-y-8">
            <DashboardPageHeader
                title="Gallery"
                description="Control public visibility, add official images, and review team submissions."
            />
            <Suspense fallback={<DashboardListSkeleton />}>
                {searchParams.then(({ status }) => (
                    <GalleryPageContent status={status} />
                ))}
            </Suspense>
        </main>
    );
}

async function GalleryPageContent({ status }: { status?: string }) {
    const validStatus = ["PENDING", "APPROVED", "REJECTED", "ARCHIVED"].includes(status ?? "")
        ? (status as GalleryImageStatus)
        : undefined;
    const selectedFilter = validStatus ?? "ALL";
    const [result, settings] = await Promise.all([
        listGalleryImages({ page: 1, pageSize: 100, status: validStatus }),
        getGallerySettings(),
    ]);

    if (!result.ok) throw new Error(result.error.message);

    return <GalleryManagementContent items={result.data.items} settings={settings} selectedFilter={selectedFilter} />;
}
