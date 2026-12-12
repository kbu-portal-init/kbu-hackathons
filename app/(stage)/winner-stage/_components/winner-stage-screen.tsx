"use client";

import { Trophy } from "lucide-react";
import { useRouter } from "next/navigation";
import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { getWinnerShow as getWinnerShowAction } from "@/actions/management/winner-show";
import { KickoffNetworkBackground } from "@/components/kickoff-network-background";
import { TeamPhoto } from "@/components/team-photo";
import type {
    PublicWinnerDTO,
    WinnerPlacement,
    WinnerShowDTO,
    WinnerShowEvent,
    WinnerShowPhase,
} from "@/lib/contracts/winners";
import { useWinnerShowRealtime } from "@/lib/realtime/winner-show-client";
import { placementDetails } from "./winner-stage-details";

const waitingHeadline = "WHO'S NEXT?";
const confettiPieces = Array.from({ length: 28 }, (_, index) => index);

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
    const revealStingerRef = useRef<HTMLAudioElement>(null);
    const [celebrating, setCelebrating] = useState(initialShow.phase === "REVEAL");
    const [audioBlocked, setAudioBlocked] = useState(false);
    const details = placementDetails[placement];
    const active = show.activePlacement === placement && show.phase !== "IDLE" && show.phase !== "FINISHED";

    const playRevealStinger = useCallback(async () => {
        const audio = revealStingerRef.current;
        if (!audio) return;

        audio.currentTime = 0;
        try {
            await audio.play();
            setAudioBlocked(false);
        } catch {
            setAudioBlocked(true);
        }
    }, []);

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

    useWinnerShowRealtime({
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
        void playRevealStinger();
        const timer = window.setTimeout(() => setCelebrating(false), 5_000);
        return () => window.clearTimeout(timer);
    }, [celebrating, playRevealStinger]);

    return (
        <main
            data-winner-stage-theme="launchpad"
            className="relative flex min-h-dvh overflow-hidden bg-background text-foreground"
        >
            {/* biome-ignore lint/a11y/useMediaCaption: decorative reveal stinger, no speech content */}
            <audio ref={revealStingerRef} src="/audio/winner-reveal-stinger.wav" preload="auto" />
            <KickoffNetworkBackground />
            {celebrating ? <WinnerConfetti /> : null}
            {audioBlocked ? (
                <button
                    type="button"
                    onClick={() => void playRevealStinger()}
                    className="fixed bottom-5 left-1/2 z-20 -translate-x-1/2 border-2 border-black bg-primary px-4 py-2 font-display text-xs font-bold uppercase tracking-[0.12em] text-primary-foreground shadow-[4px_4px_0_#000]"
                >
                    Enable reveal sound
                </button>
            ) : null}
            <div className="pointer-events-none absolute -right-32 -top-28 size-96 rotate-12 border-2 border-primary/15" />
            <div className="pointer-events-none absolute -bottom-44 -left-32 size-112 -rotate-12 border-2 border-primary/15" />

            <div className="relative z-1 mx-auto flex min-h-dvh w-full max-w-[88rem] flex-col items-center justify-center gap-16 px-5 py-16 sm:px-10 lg:gap-20 lg:px-16">
                <WinnerStageHeader details={details} />
                {show.phase === "REVEAL" && active ? (
                    <RevealContent winner={winner} details={details} celebrating={celebrating} showDivider={false} />
                ) : show.phase === "OPEN" && active ? (
                    <WaitingContent details={details} />
                ) : (
                    <ReadyContent phase={show.phase} winner={winner} details={details} />
                )}
            </div>
        </main>
    );
}

export function WinnerStagePreviewScreen({
    placement,
    winner,
}: {
    placement: WinnerPlacement;
    winner: PublicWinnerDTO;
}) {
    const details = placementDetails[placement];

    return (
        <main
            data-winner-stage-theme="launchpad"
            className="relative flex min-h-dvh overflow-hidden bg-background text-foreground"
        >
            <KickoffNetworkBackground />
            <div className="pointer-events-none absolute -right-32 -top-28 size-96 rotate-12 border-2 border-primary/15" />
            <div className="pointer-events-none absolute -bottom-44 -left-32 size-112 -rotate-12 border-2 border-primary/15" />

            <div className="relative z-1 mx-auto flex min-h-dvh w-full max-w-[88rem] flex-col items-center justify-center gap-16 px-5 py-16 sm:px-10 lg:gap-20 lg:px-16">
                <WinnerStageHeader details={details} />
                <RevealContent winner={winner} details={details} celebrating={false} showDivider={false} />
            </div>
        </main>
    );
}

function WinnerStageHeader({ details }: { details: (typeof placementDetails)[WinnerPlacement] }) {
    return (
        <header className="relative z-10 flex w-full items-start justify-between gap-4">
            <div className="flex min-w-0 flex-wrap items-center gap-6 lg:gap-8">
                <p className="flex min-h-11 shrink-0 items-center border-2 border-black bg-primary px-3 py-2 font-display text-xs font-black uppercase leading-none tracking-[0.24em] text-primary-foreground shadow-[4px_4px_0_#000] sm:px-4 lg:min-h-12 lg:px-5 lg:py-3 lg:text-base">
                    Life at KBU Hackathon / 2026
                </p>
                <div className="inline-flex min-h-11 max-w-full items-center gap-2 border-2 border-black bg-primary px-3 py-2 text-primary-foreground shadow-[4px_4px_0_#000] sm:px-4 lg:min-h-12 lg:px-5 lg:py-3">
                    <span aria-hidden="true" className="text-lg leading-none sm:text-xl">
                        {details.emoji}
                    </span>
                    <span className="font-display text-[10px] font-black uppercase leading-none tracking-[0.12em] sm:text-xs lg:text-base">
                        {details.label}
                    </span>
                </div>
            </div>
        </header>
    );
}

function WinnerConfetti() {
    return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1] overflow-hidden">
            {confettiPieces.map((index) => (
                <span
                    className="winner-confetti-piece"
                    key={index}
                    style={
                        {
                            left: `${(index * 37) % 101}%`,
                            animationDelay: `${(index * 137) % 400}ms`,
                            animationDuration: `${4.1 + ((index * 19) % 5) / 10}s`,
                            "--confetti-drift": `${((index * 29) % 61) - 30}vw`,
                            "--confetti-spin": `${360 + ((index * 43) % 520)}deg`,
                        } as CSSProperties
                    }
                />
            ))}
        </div>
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
    showDivider = true,
}: {
    winner: PublicWinnerDTO | null;
    details: (typeof placementDetails)[WinnerPlacement];
    celebrating: boolean;
    showDivider?: boolean;
}) {
    return (
        <section
            className={`grid w-full items-center gap-8 text-left lg:grid-cols-[minmax(0,0.85fr)_minmax(20rem,0.7fr)] lg:gap-14 ${celebrating ? "stage-reveal-pop winner-reveal-active" : ""}`}
        >
            <div
                className={`relative order-2 min-w-0 ${showDivider ? "pl-5 sm:pl-7" : "pl-0"} lg:order-1 ${celebrating || !showDivider ? "" : "border-l-4 border-primary"}`}
            >
                {showDivider ? <span className="winner-reveal-line" aria-hidden="true" /> : null}
                <h1 className="winner-team-name-reveal wrap-break-word font-display text-[clamp(2.35rem,6.5vw,5.75rem)] font-bold uppercase leading-[0.88] tracking-[-0.055em]">
                    {winner?.teamName ?? "Team revealed"}
                </h1>
                <p className="winner-project-reveal mt-6 wrap-break-word font-display text-xl font-bold uppercase text-primary sm:text-3xl">
                    {winner?.projectName ?? "A winning project"}
                </p>
                {winner?.summary ? (
                    <p className="winner-summary-reveal mt-6 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
                        {winner.summary}
                    </p>
                ) : null}
            </div>
            <div className="order-1 lg:order-2">
                <RevealPhotoFrame winner={winner} emoji={details.emoji} celebrating={celebrating} />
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
                Waiting for the next announcement.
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
        <section className="grid w-full items-center gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(20rem,0.7fr)] lg:gap-14">
            <div className="min-w-0">
                {winner ? (
                    <div>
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
                <RevealPhotoFrame winner={winner} emoji={details.emoji} />
            </div>
        </section>
    );
}

function RevealPhotoFrame({
    winner,
    emoji,
    celebrating = false,
}: {
    winner: PublicWinnerDTO | null;
    emoji: string;
    celebrating?: boolean;
}) {
    return (
        <div className={`relative mx-auto w-full max-w-xl ${celebrating ? "winner-photo-reveal" : ""}`}>
            <div
                className="absolute inset-0 translate-x-2 translate-y-2 border-2 border-border bg-foreground"
                aria-hidden="true"
            />
            <div className="relative border-2 border-border bg-background p-2.5">
                <div className="relative aspect-video overflow-hidden bg-secondary">
                    {winner?.imageUrl ? (
                        <TeamPhoto
                            imageUrl={winner.imageUrl}
                            logoUrl={winner.teamLogoUrl}
                            name={winner.teamName}
                            placeholder={<RevealPhotoPlaceholder emoji={emoji} />}
                            priority
                        />
                    ) : (
                        <RevealPhotoPlaceholder emoji={emoji} />
                    )}
                </div>
            </div>
        </div>
    );
}

function RevealPhotoPlaceholder({ emoji }: { emoji: string }) {
    return (
        <div className="flex h-full items-center justify-center bg-primary p-8 text-center">
            <span className="text-[clamp(7rem,18vw,13rem)] leading-none" aria-hidden="true">
                {emoji}
            </span>
        </div>
    );
}
