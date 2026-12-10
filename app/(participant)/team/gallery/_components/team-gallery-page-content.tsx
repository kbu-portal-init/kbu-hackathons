import { requireApprovedTeam } from "@/lib/auth/guards";
import { listTeamGalleryImages } from "@/lib/data/gallery";
import { TeamGalleryManagement } from "./team-gallery-management";

export async function TeamGalleryPageContent() {
    const { team } = await requireApprovedTeam();
    const images = await listTeamGalleryImages(team.id);

    return <TeamGalleryManagement images={images} />;
}
