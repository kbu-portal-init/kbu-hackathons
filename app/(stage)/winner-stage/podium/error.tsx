"use client";

import Link from "next/link";
import { PosterPanel } from "@/components/poster-panel";
import { Button, buttonVariants } from "@/components/ui/button";
import { WinnerPresentationShell } from "@/components/winner-presentation";
import { winnerPresentationLinks } from "@/lib/navigation";

export default function WinnerPodiumError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
    return (
        <WinnerPresentationShell headerAside={<h1 className="font-display text-3xl font-bold sm:text-4xl">Winners</h1>}>
            <section className="relative z-10 flex flex-1 items-center justify-center px-5 py-16">
                <PosterPanel className="flex max-w-xl flex-col items-center gap-5 bg-background/90 p-8 text-center sm:p-12">
                    <h2 className="font-display text-3xl font-bold">Could not load the podium</h2>
                    <p className="text-muted-foreground">Try again to load the latest stage-ready winners.</p>
                    <div className="flex flex-wrap justify-center gap-3">
                        <Button variant="brand" onClick={retry} className="focus-visible:outline-solid">
                            Try again
                        </Button>
                        <Link
                            href={winnerPresentationLinks.management}
                            className={buttonVariants({ variant: "outline", className: "focus-visible:outline-solid" })}
                        >
                            Back to winners
                        </Link>
                    </div>
                </PosterPanel>
            </section>
        </WinnerPresentationShell>
    );
}
