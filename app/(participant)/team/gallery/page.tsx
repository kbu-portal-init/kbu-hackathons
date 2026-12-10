import { DashboardPageHeader } from "@/components/dashboard-page-header";
import { requireApprovedTeam } from "@/lib/auth/guards";
import { listTeamGalleryImages } from "@/lib/data/gallery";
import { TeamGalleryManagement } from "./_components/team-gallery-management";

export default async function TeamGalleryPage() {
    const { team } = await requireApprovedTeam();
    const images = await listTeamGalleryImages(team.id);

    return (
        <main className="space-y-8">
            <DashboardPageHeader
                title="Gallery submissions"
                description="Share images from your project for the public KBU gallery. Each image is reviewed separately."
            />
            <TeamGalleryManagement images={images} />
        </main>
    );
}
