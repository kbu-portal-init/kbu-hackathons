"use server";

import { requireApprovedTeam } from "@/lib/auth/guards";
import type { GalleryActionResult } from "@/lib/contracts/gallery";
import { galleryImageInputSchema } from "@/lib/contracts/gallery";
import { submitTeamGalleryImage } from "@/lib/services/gallery";
import { toFieldErrors } from "@/lib/validation/zod";

export async function submitGalleryImage(input: unknown): Promise<GalleryActionResult> {
    const { team, user } = await requireApprovedTeam();
    const parsed = galleryImageInputSchema.safeParse(input);

    if (!parsed.success) {
        return {
            ok: false,
            error: {
                code: "VALIDATION_ERROR",
                message: "Invalid gallery image",
                fieldErrors: toFieldErrors(parsed.error),
            },
        };
    }

    return submitTeamGalleryImage(parsed.data, user.id, team.id);
}
