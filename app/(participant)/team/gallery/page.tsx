import { Suspense } from "react";
import { DashboardPageHeader } from "@/components/dashboard-page-header";
import { DashboardListSkeleton } from "@/components/dashboard-skeletons";
import { TeamGalleryPageContent } from "./_components/team-gallery-page-content";

export default function TeamGalleryPage() {
    return (
        <main className="space-y-8">
            <DashboardPageHeader
                title="Gallery submissions"
                description="Share memories from your team, your build, demos, and the moments in between. Each image is reviewed separately."
            />
            <Suspense fallback={<DashboardListSkeleton />}>
                <TeamGalleryPageContent />
            </Suspense>
        </main>
    );
}
