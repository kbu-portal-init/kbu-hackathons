"use client";

import { ImagePlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { GalleryDirectUpload } from "@/components/gallery-direct-upload";
import { PosterPanel } from "@/components/poster-panel";
import { Badge } from "@/components/ui/badge";
import type { GalleryImageDTO } from "@/lib/contracts/gallery";

export function TeamGalleryManagement({ images }: { images: GalleryImageDTO[] }) {
    const router = useRouter();

    const handleUploadComplete = async () => {
        router.refresh();
    };

    return (
        <div className="space-y-6">
            <PosterPanel className="flex flex-col gap-5 border-border/15 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-4">
                    <div className="flex size-11 shrink-0 items-center justify-center bg-accent text-accent-foreground">
                        <ImagePlus className="size-5" aria-hidden="true" />
                    </div>
                    <div>
                        <h2 className="font-display text-lg font-bold text-foreground">Share a hackathon memory</h2>
                        <p className="mt-1 max-w-xl text-sm leading-6 text-muted-foreground">
                            Share photos from your build, your team, demos, and the moments in between. Organizers
                            approve each image before it appears publicly.
                        </p>
                    </div>
                </div>
                <GalleryDirectUpload
                    category="team-gallery-image"
                    onUploadComplete={handleUploadComplete}
                    successMessage="submitted for review."
                    label="Choose gallery images"
                    hint="JPG, PNG, or WEBP · up to 20 at once"
                    inputId="team-gallery-image-upload"
                    className="sm:max-w-2xl"
                />
            </PosterPanel>

            {images.length === 0 ? (
                <div className="border-2 border-dashed border-border/25 p-10 text-center">
                    <p className="font-display font-semibold text-foreground">No images submitted yet.</p>
                    <p className="mt-2 text-sm text-muted-foreground">Your approved images will be listed here.</p>
                </div>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {images.map((image) => (
                        <article key={image.id} className="overflow-hidden border-2 border-border bg-card">
                            {/* biome-ignore lint/performance/noImgElement: team gallery images are stored on the configured public R2 origin */}
                            <img
                                src={image.imageUrl}
                                alt="Submitted hackathon memory"
                                className="aspect-[4/3] w-full object-cover"
                            />
                            <div className="flex items-center justify-between gap-3 p-3">
                                <Badge
                                    variant={
                                        image.status === "APPROVED"
                                            ? "accent"
                                            : image.status === "REJECTED"
                                              ? "destructive"
                                              : "secondary"
                                    }
                                >
                                    {image.status.charAt(0) + image.status.slice(1).toLowerCase()}
                                </Badge>
                                {image.rejectionReason && (
                                    <span className="truncate text-xs text-destructive">{image.rejectionReason}</span>
                                )}
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </div>
    );
}
