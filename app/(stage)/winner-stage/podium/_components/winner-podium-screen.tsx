import { cn } from "cn";
import Link from "next/link";
import type { ReactNode } from "react";
import { PosterPanel } from "@/components/poster-panel";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { WinnerPlacementLabel, WinnerPresentationPhoto } from "@/components/winner-presentation";
import type { WinnerPlacement, WinnerPodiumDTO } from "@/lib/contracts/winners";
import { winnerPresentationLinks } from "@/lib/navigation";
import { placementDetails } from "../../_components/winner-stage-details";

const podiumLayout = [
    { placement: "WINNER", position: "lg:col-start-2 lg:row-start-1" },
    {
        placement: "FIRST_RUNNER_UP",
        position: "lg:col-start-1 lg:row-start-1 lg:translate-y-8",
    },
    {
        placement: "SECOND_RUNNER_UP",
        position: "lg:col-start-3 lg:row-start-1 lg:translate-y-8",
    },
] as const satisfies ReadonlyArray<{ placement: WinnerPlacement; position: string }>;

function PodiumGrid({ children }: { children: ReactNode }) {
    return (
        <section
            aria-label="Winners podium"
            className="relative z-10 mx-auto flex min-h-0 w-full max-w-[100rem] flex-none flex-col items-center justify-start gap-6 px-6 pt-6 pb-6 text-center sm:px-10 lg:gap-[3dvh] lg:px-12 lg:pt-[2dvh] lg:pb-8"
        >
            <div className="grid w-full gap-16 lg:grid-cols-[1fr_1.2fr_1fr] lg:items-start lg:gap-x-10 lg:gap-y-0">
                {children}
            </div>
        </section>
    );
}

export function WinnerPodiumScreen({ podium }: { podium: WinnerPodiumDTO }) {
    const winners = podium.winners;
    if (!winners) {
        return (
            <section className="relative z-10 flex flex-1 items-center justify-center px-5 py-16">
                <PosterPanel className="flex max-w-xl flex-col items-center gap-5 bg-background/90 p-8 text-center sm:p-12">
                    <h2 className="font-display text-3xl font-bold">The podium is not ready yet</h2>
                    <p className="text-muted-foreground">
                        {podium.readyCount} of 3 placements ready. Prepare the Winner, 1st runner-up, and 2nd runner-up
                        to open this presentation.
                    </p>
                    <Link
                        href={winnerPresentationLinks.management}
                        className={buttonVariants({ variant: "brand", className: "focus-visible:outline-solid" })}
                    >
                        Back
                    </Link>
                </PosterPanel>
            </section>
        );
    }

    return (
        <PodiumGrid>
            {podiumLayout.map(({ placement, position }) => {
                const winner = winners[placement];
                return (
                    <article
                        key={placement}
                        data-winner-placement={placement}
                        aria-label={placementDetails[placement].label}
                        className={cn(
                            "grid min-w-0 justify-items-center gap-3 text-center lg:row-span-4 lg:grid-rows-subgrid",
                            position,
                        )}
                    >
                        <WinnerPlacementLabel
                            label={placementDetails[placement].label}
                            emphasized={placement === "WINNER"}
                        />
                        <h3
                            className={cn(
                                "w-full self-center wrap-break-word font-display font-bold leading-[1.1] tracking-tight",
                                placement === "WINNER"
                                    ? "text-3xl lg:text-[clamp(1.5rem,min(3vw,4.5dvh),3rem)]"
                                    : "text-2xl lg:text-[clamp(1.25rem,min(2.5vw,3.75dvh),2.5rem)]",
                            )}
                        >
                            {winner.teamName}
                        </h3>
                        <p className="w-full wrap-break-word text-lg font-medium leading-snug lg:text-[clamp(1rem,2.5dvh,1.375rem)]">
                            {winner.projectName}
                        </p>
                        <div className="relative w-full max-w-xl self-start lg:max-w-[min(38rem,50dvh)]">
                            <div
                                className="absolute inset-0 translate-x-2 translate-y-2 border-2 border-black bg-black"
                                aria-hidden="true"
                            />
                            <WinnerPresentationPhoto
                                winner={winner}
                                className="relative overflow-hidden border-2 border-black bg-background p-2.5"
                                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 512px, 90vw"
                            />
                        </div>
                    </article>
                );
            })}
        </PodiumGrid>
    );
}

export function WinnerPodiumSkeleton() {
    return (
        <PodiumGrid>
            <p role="status" className="sr-only">
                Loading winners podium...
            </p>
            {podiumLayout.map(({ placement, position }) => (
                <div
                    key={placement}
                    aria-hidden="true"
                    className={cn(
                        "grid w-full justify-items-center gap-3 lg:row-span-4 lg:grid-rows-subgrid",
                        position,
                    )}
                >
                    <Skeleton className="h-10 w-40 max-w-full animate-none bg-foreground/10" />
                    <Skeleton className="h-14 w-4/5 animate-none bg-foreground/10" />
                    <Skeleton className="h-7 w-3/5 animate-none bg-foreground/10" />
                    <Skeleton className="aspect-video w-full max-w-lg animate-none bg-foreground/10 lg:max-w-[min(32rem,42dvh)]" />
                </div>
            ))}
        </PodiumGrid>
    );
}
