import { cn } from "cn";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { PosterPanel } from "@/components/poster-panel";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { WinnerAwardIcon, WinnerPlacementBadge } from "@/components/winner-presentation";
import type { WinnerPlacement, WinnerPodiumDTO } from "@/lib/contracts/winners";
import { winnerPresentationLinks } from "@/lib/navigation";
import { placementDetails } from "../../_components/winner-stage-details";

const podiumLayout = [
    { placement: "WINNER", position: "lg:col-start-2 lg:row-start-1", imageSize: "lg:max-w-[min(100%,36vh)]" },
    {
        placement: "FIRST_RUNNER_UP",
        position: "lg:col-start-1 lg:row-start-1 lg:pt-14",
        imageSize: "lg:max-w-[min(100%,28vh)]",
    },
    {
        placement: "SECOND_RUNNER_UP",
        position: "lg:col-start-3 lg:row-start-1 lg:pt-20",
        imageSize: "lg:max-w-[min(100%,28vh)]",
    },
] as const satisfies ReadonlyArray<{ placement: WinnerPlacement; position: string; imageSize: string }>;

function PodiumGrid({ children }: { children: ReactNode }) {
    return (
        <section
            aria-label="Winners podium"
            className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 items-center px-5 py-5 sm:px-10 lg:pb-8"
        >
            <div className="grid w-full gap-12 lg:grid-cols-[1fr_1.15fr_1fr] lg:items-start lg:gap-8">{children}</div>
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
                        Back to winners
                    </Link>
                </PosterPanel>
            </section>
        );
    }

    return (
        <PodiumGrid>
            {podiumLayout.map(({ placement, position, imageSize }) => {
                const winner = winners[placement];
                return (
                    <article
                        key={placement}
                        data-winner-placement={placement}
                        aria-label={placementDetails[placement].label}
                        className={cn("flex min-w-0 flex-col items-center gap-5 text-center", position)}
                    >
                        <WinnerPlacementBadge placement={placement} label={placementDetails[placement].label} />
                        <PosterPanel
                            className={cn(
                                "relative flex aspect-square w-full max-w-80 items-center justify-center overflow-hidden border-accent/60 bg-background/75 text-accent",
                                imageSize,
                            )}
                        >
                            {winner.imageUrl ? (
                                <Image
                                    src={winner.imageUrl}
                                    alt={`${winner.teamName} project`}
                                    fill
                                    sizes="(min-width: 1024px) 30vw, 320px"
                                    unoptimized
                                    loading="eager"
                                    className="object-cover"
                                />
                            ) : (
                                <WinnerAwardIcon placement={placement} className="size-2/5" strokeWidth={1} />
                            )}
                        </PosterPanel>
                        <div className="flex w-full min-w-0 flex-col gap-3">
                            <h2
                                className={cn(
                                    "wrap-break-word font-display font-bold uppercase leading-[1.1] tracking-tight",
                                    placement === "WINNER"
                                        ? "text-4xl lg:text-[clamp(2rem,3.2vw,3.25rem)]"
                                        : "text-3xl lg:text-[clamp(1.5rem,2.4vw,2.5rem)]",
                                )}
                            >
                                {winner.teamName}
                            </h2>
                            <p className="wrap-break-word font-display text-xl font-bold text-accent">
                                {winner.projectName}
                            </p>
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
            {podiumLayout.map(({ placement, position, imageSize }) => (
                <div key={placement} aria-hidden="true" className={cn("flex flex-col items-center gap-5", position)}>
                    <Skeleton className="h-14 w-52 max-w-full animate-none bg-foreground/10" />
                    <Skeleton
                        className={cn("aspect-square w-full max-w-80 animate-none bg-foreground/10", imageSize)}
                    />
                    <div className="flex w-full flex-col items-center gap-3">
                        <Skeleton className="h-12 w-4/5 animate-none bg-foreground/10" />
                        <Skeleton className="h-7 w-3/5 animate-none bg-foreground/10" />
                    </div>
                </div>
            ))}
        </PodiumGrid>
    );
}
