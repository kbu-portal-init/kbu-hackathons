import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireOrganizerOrAdmin } from "@/lib/auth/guards";
import type { WinnerPlacement } from "@/lib/contracts/winners";
import { getWinnerShow } from "@/lib/data/winner-show";
import { getStageReadyWinnerByPlacement } from "@/lib/data/winners";
import { WinnerStageScreen } from "../_components/winner-stage-screen";

const placementBySlug: Record<string, WinnerPlacement> = {
    "first-runner-up": "FIRST_RUNNER_UP",
    winner: "WINNER",
    "second-runner-up": "SECOND_RUNNER_UP",
};

export default function WinnerStagePage({ params }: { params: Promise<{ placement: string }> }) {
    return (
        <Suspense
            fallback={
                <main className="flex min-h-dvh items-center justify-center bg-foreground p-8 text-background">
                    <p className="font-display text-sm font-bold uppercase tracking-[0.25em]">Loading stage…</p>
                </main>
            }
        >
            {params.then(({ placement }) => (
                <WinnerStageContent slug={placement} />
            ))}
        </Suspense>
    );
}

async function WinnerStageContent({ slug }: { slug: string }) {
    await requireOrganizerOrAdmin();
    const placement = Object.hasOwn(placementBySlug, slug) ? placementBySlug[slug] : undefined;
    if (!placement) notFound();

    const [show, winner] = await Promise.all([getWinnerShow(), getStageReadyWinnerByPlacement(placement)]);
    return <WinnerStageScreen placement={placement} initialShow={show} winner={winner} />;
}
