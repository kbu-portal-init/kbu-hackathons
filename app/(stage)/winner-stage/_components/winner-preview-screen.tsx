import Image from "next/image";
import type { PublicWinnerDTO } from "@/lib/contracts/winners";
import { placementDetails } from "./winner-stage-details";

export function WinnerPreviewScreen({ winner }: { winner: PublicWinnerDTO }) {
    const details = placementDetails[winner.placement];

    return (
        <main className="relative flex min-h-dvh overflow-auto bg-background text-foreground">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-2 bg-primary" />
            <div className="pointer-events-none absolute -right-32 -top-28 size-96 rotate-12 border-2 border-primary/15" />
            <div className="pointer-events-none absolute -bottom-44 -left-32 size-112 -rotate-12 border-2 border-primary/15" />

            <header className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-4 p-5 sm:p-8 lg:p-10">
                <div className="flex min-w-0 flex-wrap items-center gap-3">
                    <p className="shrink-0 font-display text-xs font-bold uppercase tracking-[0.28em] text-foreground/70">
                        KBU Hackathon / 2026
                    </p>
                    <div className="inline-flex max-w-full items-center gap-2 border-2 border-primary bg-primary px-3 py-2 text-primary-foreground shadow-[4px_4px_0_var(--accent)] sm:px-4">
                        <span aria-hidden="true" className="text-lg leading-none sm:text-xl">
                            {details.emoji}
                        </span>
                        <span className="font-display text-[10px] font-black uppercase leading-none tracking-[0.14em] sm:text-xs">
                            {details.label}
                        </span>
                    </div>
                </div>
            </header>

            <section className="relative z-10 mx-auto grid min-h-dvh w-full max-w-[88rem] items-center gap-8 px-5 py-28 sm:px-10 sm:py-32 lg:grid-cols-[minmax(0,0.85fr)_minmax(20rem,0.7fr)] lg:gap-14 lg:px-16">
                <div className="order-2 min-w-0 border-l-4 border-primary pl-5 sm:pl-7 lg:order-1">
                    <h1 className="wrap-break-word font-display text-[clamp(2.35rem,6.5vw,5.75rem)] font-bold uppercase leading-[0.88] tracking-[-0.055em]">
                        {winner.teamName}
                    </h1>
                    <p className="mt-6 wrap-break-word font-display text-xl font-bold uppercase text-primary sm:text-3xl">
                        {winner.projectName}
                    </p>
                    {winner.summary ? (
                        <p className="mt-6 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
                            {winner.summary}
                        </p>
                    ) : null}
                </div>

                <div className="order-1 lg:order-2">
                    {winner.imageUrl ? (
                        <div className="relative aspect-square overflow-hidden border-2 border-foreground/25 bg-card shadow-[14px_14px_0_color-mix(in_srgb,var(--primary)_55%,transparent)]">
                            <Image
                                src={winner.imageUrl}
                                alt={`${winner.teamName} project`}
                                fill
                                unoptimized
                                className="object-cover"
                                priority
                            />
                        </div>
                    ) : (
                        <div className="flex aspect-square items-center justify-center border-2 border-foreground bg-primary p-8 text-center shadow-[14px_14px_0_color-mix(in_srgb,var(--accent)_70%,transparent)]">
                            <span className="text-[clamp(7rem,18vw,13rem)] leading-none" aria-hidden="true">
                                {details.emoji}
                            </span>
                        </div>
                    )}
                </div>
            </section>
        </main>
    );
}
