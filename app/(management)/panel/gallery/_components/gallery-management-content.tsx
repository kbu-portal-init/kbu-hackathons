"use client";

import { ChevronLeft, ChevronRight, ImagePlus, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { reviewGalleryImage, saveGallerySettings } from "@/actions/management/gallery";
import { GalleryDirectUpload } from "@/components/gallery-direct-upload";
import { PosterPanel } from "@/components/poster-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { PaginationMeta } from "@/lib/contracts/common";
import type { GalleryImageDTO, GallerySettingsDTO, GallerySortBy } from "@/lib/contracts/gallery";

const filters = ["ALL", "PENDING", "APPROVED", "REJECTED", "ARCHIVED"] as const;

export function GalleryManagementContent({
    items,
    meta,
    settings,
    selectedFilter,
}: {
    items: GalleryImageDTO[];
    meta: PaginationMeta;
    settings: GallerySettingsDTO | null;
    selectedFilter: (typeof filters)[number];
}) {
    const router = useRouter();
    const [isEnabled, setIsEnabled] = useState(settings?.isEnabled ?? false);
    const [sortBy, setSortBy] = useState<GallerySortBy>(settings?.sortBy ?? "CREATED_AT");
    const [saving, setSaving] = useState(false);

    const handleSettingsSave = async () => {
        setSaving(true);
        try {
            const result = await saveGallerySettings({ isEnabled, sortBy });
            if (!result.ok) {
                toast.error(result.error.message);
                return;
            }
            toast.success("Gallery settings saved");
            router.refresh();
        } finally {
            setSaving(false);
        }
    };

    const handleReview = async (id: string, status: "APPROVED" | "REJECTED" | "ARCHIVED") => {
        const result = await reviewGalleryImage({ galleryImageId: id, status });
        if (!result.ok) {
            toast.error(result.error.message);
            return;
        }
        toast.success(`Image ${status.toLowerCase()}`);
        router.refresh();
    };

    const handleOfficialUploadComplete = async () => {
        router.refresh();
    };

    const filterHref = (filter: (typeof filters)[number]) => {
        if (filter === "ALL") return "/panel/gallery";
        return `/panel/gallery?status=${filter}`;
    };

    const pageHref = (page: number) => {
        const params = new URLSearchParams();
        if (selectedFilter !== "ALL") params.set("status", selectedFilter);
        if (page > 1) params.set("page", String(page));
        const query = params.toString();
        return `/panel/gallery${query ? `?${query}` : ""}`;
    };

    const pageCount = Math.max(1, Math.ceil(meta.total / meta.pageSize));

    return (
        <div className="space-y-6">
            <PosterPanel className="grid gap-6 border-border/15 p-5 lg:grid-cols-[1fr_auto] lg:items-end">
                <div>
                    <p className="font-display text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                        Public display
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                        <label className="flex min-h-11 items-center gap-3 border-2 border-border px-3 text-sm font-semibold">
                            <input
                                type="checkbox"
                                checked={isEnabled}
                                onChange={(event) => setIsEnabled(event.target.checked)}
                                className="size-4 accent-primary"
                            />
                            Gallery enabled
                        </label>
                        <label className="flex min-h-11 items-center gap-3 border-2 border-border px-3 text-sm font-semibold">
                            <span>Sort by</span>
                            <select
                                value={sortBy}
                                onChange={(event) => setSortBy(event.target.value as GallerySortBy)}
                                className="bg-transparent py-1 text-sm focus-visible:outline-2 focus-visible:outline-primary"
                            >
                                <option value="CREATED_AT">Created date</option>
                                <option value="UPDATED_AT">Updated date</option>
                            </select>
                        </label>
                    </div>
                </div>
                <Button variant="brand" onClick={() => void handleSettingsSave()} disabled={saving}>
                    <Save data-icon="inline-start" />
                    {saving ? "Saving..." : "Save gallery settings"}
                </Button>
            </PosterPanel>

            <PosterPanel className="flex flex-col gap-4 border-border/15 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                    <ImagePlus className="mt-0.5 size-5 text-primary" aria-hidden="true" />
                    <div>
                        <h2 className="font-display font-bold text-foreground">Add an official image</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Official uploads are approved immediately and appear without captions.
                        </p>
                    </div>
                </div>
                <GalleryDirectUpload
                    category="gallery-image"
                    onUploadComplete={handleOfficialUploadComplete}
                    successMessage="added to the gallery."
                    label="Choose official images"
                    hint="JPG, PNG, or WEBP · up to 20 at once"
                    inputId="official-gallery-image-upload"
                    className="sm:max-w-2xl"
                />
            </PosterPanel>

            <div className="flex flex-wrap gap-2">
                {filters.map((filter) => (
                    <Button
                        key={filter}
                        variant={selectedFilter === filter ? "default" : "outline"}
                        size="sm"
                        onClick={() => {
                            router.push(filterHref(filter));
                        }}
                    >
                        {filter.charAt(0) + filter.slice(1).toLowerCase()}
                    </Button>
                ))}
            </div>

            {items.length === 0 ? (
                <div className="border-2 border-dashed border-border/25 p-12 text-center">
                    <p className="font-display font-semibold text-foreground">No gallery images in this view.</p>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Team requests will appear here after they are submitted.
                    </p>
                </div>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {items.map((item) => (
                        <article key={item.id} className="overflow-hidden border-2 border-border bg-card">
                            {/* biome-ignore lint/performance/noImgElement: gallery images are stored on the configured public R2 origin */}
                            <img
                                src={item.imageUrl}
                                alt={item.teamName ? `${item.teamName} gallery submission` : "Official gallery image"}
                                className="aspect-[4/3] w-full object-cover"
                            />
                            <div className="space-y-3 p-4">
                                <div className="flex items-center justify-between gap-2">
                                    <Badge
                                        variant={
                                            item.status === "APPROVED"
                                                ? "accent"
                                                : item.status === "REJECTED"
                                                  ? "destructive"
                                                  : "secondary"
                                        }
                                    >
                                        {item.status.charAt(0) + item.status.slice(1).toLowerCase()}
                                    </Badge>
                                    <span className="truncate text-xs text-muted-foreground">
                                        {item.teamName ?? "Official upload"}
                                    </span>
                                </div>
                                {item.rejectionReason && (
                                    <p className="text-xs text-destructive">{item.rejectionReason}</p>
                                )}
                                <div className="flex flex-wrap gap-2">
                                    {item.status !== "APPROVED" && (
                                        <Button
                                            size="sm"
                                            variant="brand"
                                            onClick={() => void handleReview(item.id, "APPROVED")}
                                        >
                                            Approve
                                        </Button>
                                    )}
                                    {item.status === "PENDING" && (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => void handleReview(item.id, "REJECTED")}
                                        >
                                            Reject
                                        </Button>
                                    )}
                                    {item.status === "APPROVED" && (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => void handleReview(item.id, "ARCHIVED")}
                                        >
                                            Archive
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            )}

            {(meta.total > 0 || meta.page > 1) && (
                <nav aria-label="Gallery pagination" className="flex flex-wrap items-center justify-between gap-3">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={meta.page <= 1}
                        onClick={() => router.push(pageHref(meta.page - 1))}
                    >
                        <ChevronLeft data-icon="inline-start" />
                        Previous
                    </Button>
                    <span className="text-sm text-muted-foreground">
                        Page {meta.page} of {pageCount} · {meta.total} images
                    </span>
                    <Button
                        type="button"
                        variant="outline"
                        disabled={!meta.hasNextPage}
                        onClick={() => router.push(pageHref(meta.page + 1))}
                    >
                        Next
                        <ChevronRight data-icon="inline-end" />
                    </Button>
                </nav>
            )}
        </div>
    );
}
