import { cn } from "cn";
import type { ReactNode } from "react";
import { KickoffNetworkBackground } from "@/components/kickoff-network-background";
import { TeamPhoto } from "@/components/team-photo";
import type { PublicWinnerDTO } from "@/lib/contracts/winners";

export function WinnerPresentationShell({
    children,
    centered = false,
    label,
}: {
    children: ReactNode;
    centered?: boolean;
    label?: string;
}) {
    const content = (
        <>
            <header className="relative z-10 flex w-full shrink-0 items-center justify-center px-5 py-2 sm:px-8 lg:px-16">
                <div className="flex flex-wrap items-center justify-center gap-4 lg:gap-6">
                    <p className="flex min-h-11 items-center border-2 border-black bg-primary px-3 py-2 font-display text-xs font-black uppercase leading-none tracking-[0.24em] text-primary-foreground shadow-[4px_4px_0_#000] sm:px-4 lg:min-h-12 lg:px-5 lg:py-3 lg:text-base">
                        Life at KBU Hackathon / 2026
                    </p>
                    {label ? (
                        <p className="flex min-h-11 items-center border-2 border-black bg-primary px-3 py-2 font-display text-xs font-black uppercase leading-none tracking-[0.18em] text-primary-foreground shadow-[4px_4px_0_#000] sm:px-4 lg:min-h-12 lg:px-5 lg:py-3 lg:text-base">
                            {label}
                        </p>
                    ) : null}
                </div>
            </header>
            {children}
        </>
    );

    return (
        <main
            data-winner-stage-theme="launchpad"
            className={cn(
                "relative isolate flex min-h-dvh flex-col bg-background text-foreground",
                !centered && "lg:h-dvh",
            )}
        >
            <div
                aria-hidden="true"
                className="winner-ambient kickoff-ambient pointer-events-none fixed inset-0 -z-10 overflow-hidden"
            />
            <KickoffNetworkBackground />
            {centered ? (
                <div className="relative z-10 my-auto flex w-full shrink-0 flex-col gap-4 py-4 sm:gap-5">{content}</div>
            ) : (
                content
            )}
        </main>
    );
}

export function WinnerPresentationTitle({ plural = false }: { plural?: boolean }) {
    return (
        <h2 className="font-display text-[clamp(2rem,min(4.5vw,7dvh),4.5rem)] font-black uppercase leading-none tracking-tight">
            {plural ? "Winning Teams" : "Winning Team"}
        </h2>
    );
}

export function WinnerPlacementLabel({ label, emphasized = false }: { label: string; emphasized?: boolean }) {
    return (
        <div className="flex min-h-10 items-center justify-center">
            <p
                className={cn(
                    "winner-placement-text font-display font-bold uppercase leading-tight text-primary",
                    emphasized
                        ? "text-[clamp(1.5rem,min(3vw,2.5rem),2.5rem)]"
                        : "text-[clamp(1.125rem,min(2vw,3.5dvh),1.75rem)]",
                )}
            >
                {label}
            </p>
        </div>
    );
}

export function WinnerPresentationPhoto({
    winner,
    className,
    sizes,
}: {
    winner: PublicWinnerDTO;
    className?: string;
    sizes: string;
}) {
    return (
        <div className={cn("relative aspect-video w-full shrink-0", className)}>
            <TeamPhoto
                imageUrl={winner.imageUrl}
                logoUrl={winner.teamLogoUrl}
                name={winner.teamName}
                sizes={sizes}
                priority
                placeholder={
                    <div className="flex h-full items-center justify-center bg-muted text-base text-muted-foreground">
                        Photo not provided
                    </div>
                }
            />
        </div>
    );
}
