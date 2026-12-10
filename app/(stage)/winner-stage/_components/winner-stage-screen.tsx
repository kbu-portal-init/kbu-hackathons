"use client";

import { Maximize, Radio, Trophy } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { getWinnerShow as getWinnerShowAction } from "@/actions/management/winner-show";
import { Button, buttonVariants } from "@/components/ui/button";
import type {
    PublicWinnerDTO,
    WinnerPlacement,
    WinnerShowDTO,
    WinnerShowEvent,
    WinnerShowPhase,
} from "@/lib/contracts/winners";
import { useWinnerShowRealtime } from "@/lib/realtime/winner-show-client";
import { StageMusicToggle } from "../../_components/stage-music-toggle";
import { placementDetails } from "./winner-stage-details";

const WAITING_AUDIO = "/audio/nastelbom-victory-400621.mp3";
const waitingHeadline = "WHO'S NEXT?";

const phaseLabels: Record<WinnerShowPhase, string> = {
    IDLE: "Stage ready",
    OPEN: "The next reveal",
    REVEAL: "Meet the team",
    FINISHED: "Reveal complete",
};

export const stagePathByPlacement: Record<WinnerPlacement, string> = {
    FIRST_RUNNER_UP: "/winner-stage/first-runner-up",
    WINNER: "/winner-stage/winner",
    SECOND_RUNNER_UP: "/winner-stage/second-runner-up",
};

export function WinnerStageScreen({
    placement,
    initialShow,
    winner,
}: {
    placement: WinnerPlacement;
    initialShow: WinnerShowDTO;
    winner: PublicWinnerDTO | null;
}) {
    const router = useRouter();
    const [show, setShow] = useState(initialShow);
    const showRef = useRef(initialShow);
    const [celebrating, setCelebrating] = useState(initialShow.phase === "REVEAL");
    const [footerVisible, setFooterVisible] = useState(true);
    const details = placementDetails[placement];
    const active = show.activePlacement === placement && show.phase !== "IDLE" && show.phase !== "FINISHED";

    const applyShow = useCallback(
        (next: WinnerShowDTO | WinnerShowEvent) => {
            const normalized: WinnerShowDTO = "id" in next ? next : { ...showRef.current, ...next };
            if (normalized.revision <= showRef.current.revision) return false;

            const previousPhase = showRef.current.phase;

            showRef.current = normalized;
            setShow(normalized);

            if (
                normalized.activePlacement &&
                normalized.activePlacement !== placement &&
                normalized.phase !== "IDLE" &&
                normalized.phase !== "FINISHED"
            ) {
                router.replace(stagePathByPlacement[normalized.activePlacement]);
                return false;
            }

            if (normalized.phase === "REVEAL" && previousPhase !== "REVEAL") setCelebrating(true);
            router.refresh();
            return true;
        },
        [placement, router],
    );

    const { status } = useWinnerShowRealtime({
        channels: ["winner-show-2026"],
        events: ["winner-show.changed", "winner.changed"],
        onData: ({ event, data }) => {
            if (event === "winner-show.changed") {
                applyShow(data);
                return;
            }
            if (data.placements.includes(placement)) router.refresh();
        },
    });

    useEffect(() => {
        if (
            initialShow.activePlacement &&
            initialShow.activePlacement !== placement &&
            initialShow.phase !== "IDLE" &&
            initialShow.phase !== "FINISHED"
        ) {
            router.replace(stagePathByPlacement[initialShow.activePlacement]);
        }
    }, [initialShow.activePlacement, initialShow.phase, placement, router]);

    useEffect(() => {
        if (initialShow.revision > showRef.current.revision) {
            showRef.current = initialShow;
            setShow(initialShow);
        }
    }, [initialShow]);

    useEffect(() => {
        const timer = window.setInterval(() => {
            void (async () => {
                try {
                    const result = await getWinnerShowAction();
                    if (result.ok) {
                        const applied = applyShow(result.data);
                        if (!applied) router.refresh();
                    }
                } catch {
                    // Realtime remains the primary transport; the next interval retries the database read.
                }
            })();
        }, 4_000);

        return () => window.clearInterval(timer);
    }, [applyShow, router]);

    useEffect(() => {
        if (!celebrating) return;
        const timer = window.setTimeout(() => setCelebrating(false), 2_400);
        return () => window.clearTimeout(timer);
    }, [celebrating]);

    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key !== "F8") return;
            event.preventDefault();
            setFooterVisible((visible) => !visible);
        }

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);

    return (
        <main className="relative flex min-h-dvh overflow-hidden bg-background text-foreground">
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
                <div className="flex items-center gap-2 border-2 border-foreground/25 bg-card px-3 py-2 font-display text-[10px] font-bold uppercase tracking-widest text-foreground">
                    <Radio className={`size-3 ${status === "connected" ? "text-primary" : "text-muted-foreground"}`} />
                    {status === "connected" ? "Live" : "Standby"}
                </div>
            </header>

            <div className="relative z-1 mx-auto flex min-h-dvh w-full max-w-[88rem] flex-col justify-center px-5 pb-28 pt-28 sm:px-10 sm:pb-32 lg:px-16">
                {show.phase === "REVEAL" && active ? (
                    <RevealContent winner={winner} details={details} celebrating={celebrating} />
                ) : show.phase === "OPEN" && active ? (
                    <WaitingContent details={details} />
                ) : (
                    <ReadyContent phase={show.phase} winner={winner} details={details} />
                )}
            </div>

            <footer
                aria-hidden={!footerVisible}
                className={`absolute inset-x-0 bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 border-t-2 border-background/25 bg-foreground/95 px-5 py-4 backdrop-blur-sm transition-opacity sm:px-8 lg:px-10 ${footerVisible ? "opacity-100" : "pointer-events-none invisible opacity-0"}`}
            >
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-background/75">
                    {phaseLabels[show.phase]}
                    {active ? ` · ${details.label}` : ""}
                </p>
                <div className="flex items-center gap-2">
                    <StageMusicToggle
                        locale="en"
                        volume={0.35}
                        src={WAITING_AUDIO}
                        showLabel
                        keyboardShortcut="F7"
                        className={buttonVariants({
                            variant: "ghost",
                            className:
                                "border-background/40 bg-background/10 text-background hover:bg-accent hover:text-accent-foreground focus-visible:outline-background",
                        })}
                    />
                    <FullscreenButton />
                </div>
            </footer>
        </main>
    );
}

function WaitingContent({ details }: { details: (typeof placementDetails)[WinnerPlacement] }) {
    return (
        <section className="mx-auto w-full max-w-4xl text-center">
            <p className="font-display text-sm font-bold uppercase tracking-[0.3em] text-primary">Get ready</p>
            <div className="mt-7 flex items-center justify-center gap-4 text-7xl sm:text-8xl" aria-hidden="true">
                <span>{details.emoji}</span>
                <span className="animate-pulse text-primary">✦</span>
            </div>
            <h1 className="mt-8 font-display text-[clamp(3.5rem,12vw,9rem)] font-bold uppercase leading-[0.82] tracking-[-0.06em]">
                <span className="sr-only">Who&apos;s next?</span>
                <span aria-hidden="true" className="inline-flex whitespace-nowrap">
                    {Array.from(waitingHeadline).map((character, index) =>
                        character === " " ? (
                            <span key="waiting-space" className="inline-block w-[0.28em]">
                                &nbsp;
                            </span>
                        ) : (
                            <span
                                key={character}
                                className="stage-wave-letter inline-block"
                                style={{ animationDelay: `${index * 75}ms` }}
                            >
                                {character}
                            </span>
                        ),
                    )}
                </span>
            </h1>
            <p className="mx-auto mt-8 max-w-xl text-lg leading-8 text-muted-foreground sm:text-xl">
                The next {details.label} is about to step into the spotlight.
            </p>
        </section>
    );
}

function RevealContent({
    winner,
    details,
    celebrating,
}: {
    winner: PublicWinnerDTO | null;
    details: (typeof placementDetails)[WinnerPlacement];
    celebrating: boolean;
}) {
    return (
        <section
            className={`grid items-center gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(20rem,0.7fr)] lg:gap-14 ${celebrating ? "stage-reveal-pop" : ""}`}
        >
            <div className="order-2 min-w-0 border-l-4 border-primary pl-5 sm:pl-7 lg:order-1">
                <h1 className="wrap-break-word font-display text-[clamp(2.35rem,6.5vw,5.75rem)] font-bold uppercase leading-[0.88] tracking-[-0.055em]">
                    {winner?.teamName ?? "Team revealed"}
                </h1>
                <p className="mt-6 wrap-break-word font-display text-xl font-bold uppercase text-primary sm:text-3xl">
                    {winner?.projectName ?? "A winning project"}
                </p>
                {winner?.summary ? (
                    <p className="mt-6 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
                        {winner.summary}
                    </p>
                ) : null}
            </div>
            <div className="order-1 lg:order-2">
                {winner?.imageUrl ? (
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
    );
}

function ReadyContent({
    phase,
    winner,
    details,
}: {
    phase: WinnerShowPhase;
    winner: PublicWinnerDTO | null;
    details: (typeof placementDetails)[WinnerPlacement];
}) {
    if (phase === "FINISHED") {
        return <FinishedContent winner={winner} details={details} />;
    }

    return (
        <section className="mx-auto max-w-3xl text-center">
            <Trophy className="mx-auto size-16 text-primary sm:size-24" aria-hidden="true" />
            <h1 className="mt-8 font-display text-[clamp(3.5rem,10vw,8rem)] font-bold uppercase leading-[0.82] tracking-[-0.06em]">
                Stage ready
            </h1>
            <p className="mt-7 text-lg leading-8 text-muted-foreground sm:text-xl">
                Waiting for the controller to open the next reveal.
            </p>
        </section>
    );
}

function FinishedContent({
    winner,
    details,
}: {
    winner: PublicWinnerDTO | null;
    details: (typeof placementDetails)[WinnerPlacement];
}) {
    return (
        <section className="grid items-center gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(20rem,0.7fr)] lg:gap-14">
            <div className="min-w-0">
                {winner ? (
                    <div className="border-l-4 border-primary pl-4 sm:pl-6">
                        <h2 className="wrap-break-word font-display text-[clamp(1.8rem,4vw,3.25rem)] font-bold uppercase leading-[0.92]">
                            {winner.teamName}
                        </h2>
                        <p className="mt-3 wrap-break-word font-display text-lg font-bold uppercase text-primary sm:text-2xl">
                            {winner.projectName}
                        </p>
                    </div>
                ) : null}
            </div>
            <div>
                {winner?.imageUrl ? (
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
    );
}

function FullscreenButton() {
    async function enterFullscreen() {
        if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.();
        else await document.exitFullscreen?.();
    }

    return (
        <Button
            type="button"
            variant="ghost"
            size="icon"
            className="border-2 border-background/40 bg-background/10 text-background hover:bg-accent hover:text-accent-foreground focus-visible:outline-background"
            aria-label="Toggle fullscreen"
            onClick={() => void enterFullscreen()}
        >
            <Maximize />
        </Button>
    );
}
