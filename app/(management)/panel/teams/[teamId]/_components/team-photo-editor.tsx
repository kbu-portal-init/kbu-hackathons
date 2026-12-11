"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { updateTeamPhoto } from "@/actions/management/team-photo";
import { FileUpload } from "@/components/file-upload";
import { PosterPanel } from "@/components/poster-panel";
import { TeamPhoto } from "@/components/team-photo";

export function TeamPhotoEditor({
    teamId,
    name,
    imageUrl,
    logoUrl,
}: {
    teamId: string;
    name: string;
    imageUrl: string | null;
    logoUrl: string | null;
}) {
    const router = useRouter();

    async function save(teamImageUrl: string | null) {
        const result = await updateTeamPhoto({ teamId, teamImageUrl });
        if (!result.ok) throw new Error(result.error.message);
        toast.success(teamImageUrl ? "Team photo saved" : "Team photo removed");
        router.refresh();
    }

    return (
        <PosterPanel className="grid gap-4 p-4 sm:grid-cols-[minmax(0,18rem)_1fr] sm:items-center">
            <div className="relative aspect-video overflow-hidden bg-muted">
                <TeamPhoto
                    imageUrl={imageUrl}
                    logoUrl={logoUrl}
                    name={name}
                    sizes="(max-width: 640px) 100vw, 288px"
                    placeholder={
                        <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                            No team photo or logo
                        </div>
                    }
                />
            </div>
            <div className="flex min-w-0 flex-col gap-3">
                <h2 className="font-display text-lg font-semibold">Team photo</h2>
                <p className="text-sm text-muted-foreground">
                    Used for homepage winners, previews, podium, and reveals. The team logo appears when no photo is
                    available.
                </p>
                <FileUpload
                    category="team-photo"
                    uploadContext={{ teamId }}
                    currentFile={imageUrl}
                    accept="image/jpeg,image/png,image/webp"
                    label="Upload team photo"
                    uploadHint="JPG, PNG, or WEBP up to 5 MB"
                    editDescription="Replace or remove the team photo used for winner presentations."
                    inputId="team-photo-upload"
                    variant="detailed"
                    onUploadComplete={(url) => save(url)}
                    onRemove={() => save(null)}
                />
            </div>
        </PosterPanel>
    );
}
