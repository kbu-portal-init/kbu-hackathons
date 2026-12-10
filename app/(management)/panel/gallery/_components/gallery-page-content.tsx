import { listGalleryImages } from "@/actions/management/gallery";
import type { GalleryImageStatus } from "@/lib/contracts/gallery";
import { getGallerySettings } from "@/lib/data/gallery";
import { GalleryManagementContent } from "./gallery-management-content";

const PAGE_SIZE = 20;

export async function GalleryPageContent({ status, page }: { status?: string; page?: string }) {
    const validStatus = ["PENDING", "APPROVED", "REJECTED", "ARCHIVED"].includes(status ?? "")
        ? (status as GalleryImageStatus)
        : undefined;
    const parsedPage = Number.parseInt(page ?? "1", 10);
    const requestedPage = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const selectedFilter = validStatus ?? "ALL";
    const [result, settings] = await Promise.all([
        listGalleryImages({ page: requestedPage, pageSize: PAGE_SIZE, status: validStatus }),
        getGallerySettings(),
    ]);

    if (!result.ok) throw new Error(result.error.message);

    return (
        <GalleryManagementContent
            items={result.data.items}
            meta={result.data.meta}
            settings={settings}
            selectedFilter={selectedFilter}
        />
    );
}
