import { Award, Trophy } from "lucide-react";
import Image from "next/image";
import { PosterPanel } from "@/components/poster-panel";
import { Badge } from "@/components/ui/badge";
import type { PublicWinnerDTO } from "@/lib/contracts/winners";
import { placementDetails } from "./winner-stage-details";

export function WinnerPreviewScreen({ winner }: { winner: PublicWinnerDTO }) {
    const details = placementDetails[winner.placement];
    const AwardIcon = winner.placement === "WINNER" ? Trophy : Award;

    return (
        <main
            data-winner-preview={winner.placement}
            className="relative isolate flex min-h-dvh flex-col overflow-x-clip bg-background text-foreground"
        >
            <div aria-hidden="true" className="pointer-events-none fixed inset-0">
                <Image
                    src="/images/kbu.webp"
                    alt=""
                    fill
                    sizes="100vw"
                    loading="eager"
                    className="object-cover object-[65%_center] lg:object-center"
                />
                <div className="absolute inset-0 bg-[image:var(--winner-preview-scrim)]" />
            </div>

            <header className="relative z-10 flex flex-wrap items-start justify-between gap-6 p-5 sm:p-8 lg:px-12 lg:py-10">
                <p className="flex items-stretch gap-3 font-display font-bold uppercase sm:gap-4">
                    <span className="flex flex-col justify-center text-2xl leading-[0.95] tracking-tight sm:text-3xl">
                        <span>KBU</span>
                        <span>Hackathon</span>
                    </span>
                    <span className="flex items-center bg-primary px-3 py-3 text-2xl leading-none tracking-tight text-primary-foreground sm:px-4 sm:text-3xl">
                        2026
                    </span>
                </p>
                <Badge
                    variant="accent"
                    className="h-auto max-w-full gap-3 rounded-none border-accent px-4 py-3 font-display text-base font-bold uppercase sm:px-5 sm:text-xl"
                >
                    <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center sm:size-7">
                        <AwardIcon className="size-full" strokeWidth={1.75} />
                    </span>
                    {details.label}
                </Badge>
            </header>

            <section className="relative z-10 mx-auto grid w-full max-w-[88rem] flex-1 items-center gap-10 px-5 py-12 sm:px-10 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.7fr)] lg:gap-16 lg:px-16 lg:pb-24">
                <div className="min-w-0 border-l-4 border-primary pl-5 sm:pl-7">
                    <h1 className="wrap-break-word font-display text-[clamp(2.35rem,6.5vw,5.75rem)] font-bold uppercase leading-[1.05] tracking-[-0.055em]">
                        {winner.teamName}
                    </h1>
                    <p className="mt-6 wrap-break-word font-display text-xl font-bold text-primary sm:text-3xl">
                        {winner.projectName}
                    </p>
                    {winner.summary ? (
                        <p className="mt-6 max-w-2xl wrap-break-word text-base leading-7 text-muted-foreground sm:text-lg">
                            {winner.summary}
                        </p>
                    ) : null}
                </div>

                <div className="mx-auto w-full max-w-md lg:max-w-none">
                    {winner.imageUrl ? (
                        <PosterPanel className="relative aspect-square overflow-hidden border-foreground/30 shadow-[10px_10px_0_color-mix(in_srgb,var(--primary)_60%,transparent)]">
                            <Image
                                src={winner.imageUrl}
                                alt={`${winner.teamName} project`}
                                fill
                                sizes="(min-width: 1408px) 490px, (min-width: 1024px) 38vw, (min-width: 512px) 448px, calc(100vw - 40px)"
                                unoptimized
                                className="object-cover"
                                loading="eager"
                            />
                        </PosterPanel>
                    ) : (
                        <PosterPanel className="flex aspect-square flex-col items-center justify-center gap-6 border-accent/40 bg-background/75 p-8 text-center text-accent">
                            <AwardIcon className="size-32 sm:size-44" strokeWidth={1} aria-hidden="true" />
                            <span className="font-display text-xl font-bold uppercase sm:text-2xl">
                                {details.label}
                            </span>
                        </PosterPanel>
                    )}
                </div>
            </section>
        </main>
    );
}
