"use client";

import { Rocket } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { KickoffStageDTO } from "@/lib/contracts/kickoff";
import type { Messages } from "@/lib/i18n/messages";

type Props = {
    initialStage: KickoffStageDTO | null;
    t: Messages["kickoff"];
};

const TICK_INTERVAL_MS = 1_000;
const POLL_INTERVAL_MS = 15_000;

function pad(value: number): string {
    return String(value).padStart(2, "0");
}

async function fetchStage(): Promise<KickoffStageDTO | null | undefined> {
    try {
        const response = await fetch("/api/kickoff");
        if (!response.ok) return undefined;
        const json = await response.json();
        if (json?.ok) return json.data as KickoffStageDTO | null;
        return undefined;
    } catch {
        return undefined;
    }
}

export function KickoffStage({ initialStage, t }: Props) {
    const [stage, setStage] = useState<KickoffStageDTO | null>(initialStage);
    const [now, setNow] = useState<number | null>(null);
    const [pollFailed, setPollFailed] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const contentFetchRef = useRef(false);
    const pollFailuresRef = useRef(0);

    // Local tick: drives the countdown and the exact reveal transition.
    useEffect(() => {
        setNow(Date.now());
        const id = setInterval(() => setNow(Date.now()), TICK_INTERVAL_MS);
        return () => clearInterval(id);
    }, []);

    // Poll: picks up schedule/content changes from the admin panel.
    useEffect(() => {
        const id = setInterval(() => {
            void fetchStage().then((data) => {
                if (data !== undefined) {
                    pollFailuresRef.current = 0;
                    setPollFailed(false);
                    setStage(data);
                    return;
                }
                pollFailuresRef.current += 1;
                if (pollFailuresRef.current >= 2) setPollFailed(true);
            });
        }, POLL_INTERVAL_MS);
        return () => clearInterval(id);
    }, []);

    const revealAtMs = stage ? Date.parse(stage.revealAt) : Number.NaN;
    const locallyRevealed = now !== null && Number.isFinite(revealAtMs) && now >= revealAtMs;
    const revealed = stage !== null && (stage.revealed || locallyRevealed);
    const content = revealed ? (stage?.content ?? null) : null;

    // Local countdown crossed revealAt (or the server state lags): fetch content now
    // instead of waiting for the next poll. Runs at most once per transition.
    useEffect(() => {
        if (!revealed) {
            contentFetchRef.current = false;
            return;
        }
        if (stage === null || stage.content !== null || contentFetchRef.current) return;
        contentFetchRef.current = true;
        let cancelled = false;
        void fetchStage().then((data) => {
            if (!cancelled && data !== undefined) setStage(data);
        });
        return () => {
            cancelled = true;
        };
    }, [revealed, stage]);

    const view = stage === null ? "unscheduled" : !revealed ? "countdown" : content ? "reveal" : "waiting";
    const previousViewRef = useRef(view);

    // GSAP entrance for the current view, same data-reveal/fx-armed pattern as
    // components/scroll-fx.tsx, but timeline-on-mount (the stage does not scroll).
    useEffect(() => {
        const launchesRocket = previousViewRef.current === "countdown" && view === "reveal";
        previousViewRef.current = view;

        const root = document.documentElement;
        const targets = containerRef.current?.querySelectorAll<HTMLElement>("[data-reveal]") ?? [];
        if (targets.length === 0) return;
        const rocket = containerRef.current?.querySelector<HTMLElement>("[data-rocket]");
        const entranceTargets = launchesRocket && rocket ? [...targets].filter((target) => target !== rocket) : targets;

        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reducedMotion) {
            for (const target of targets) target.style.opacity = "1";
            return;
        }

        let killed = false;
        let cleanup = () => {};
        root.classList.add("fx-armed");

        import("gsap")
            .then(({ gsap }) => {
                if (killed) return;
                gsap.fromTo(
                    entranceTargets,
                    { opacity: 0, y: 24 },
                    { opacity: 1, y: 0, duration: 0.6, ease: "power2.out", stagger: 0.08 },
                );
                if (launchesRocket && rocket) {
                    gsap.to(rocket, {
                        x: 120,
                        y: -160,
                        rotation: 45,
                        opacity: 0,
                        duration: 0.9,
                        ease: "power2.in",
                    });
                }
                cleanup = () => gsap.killTweensOf(targets);
            })
            .catch(() => {
                root.classList.remove("fx-armed");
                for (const target of targets) target.style.opacity = "1";
            });

        return () => {
            killed = true;
            cleanup();
            root.classList.remove("fx-armed");
        };
    }, [view]);

    const remaining = view === "countdown" && now !== null ? Math.max(0, revealAtMs - now) : 0;
    const units = [
        { key: "days", value: now === null ? "--" : String(Math.floor(remaining / 86_400_000)), label: t.days },
        { key: "hours", value: now === null ? "--" : pad(Math.floor(remaining / 3_600_000) % 24), label: t.hours },
        { key: "minutes", value: now === null ? "--" : pad(Math.floor(remaining / 60_000) % 60), label: t.minutes },
        { key: "seconds", value: now === null ? "--" : pad(Math.floor(remaining / 1_000) % 60), label: t.seconds },
    ];

    return (
        <main
            ref={containerRef}
            className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 py-16 text-center"
        >
            <div className="flex w-full max-w-6xl flex-col items-center gap-10">
                <p
                    data-reveal
                    className="font-display text-xs font-semibold uppercase tracking-[0.35em] text-muted-foreground"
                >
                    {t.eyebrow}
                </p>

                {(view === "countdown" || view === "reveal") && (
                    <span aria-hidden="true" data-reveal data-rocket className="text-primary">
                        <Rocket className="size-12" strokeWidth={1.75} />
                    </span>
                )}

                {view === "unscheduled" ? (
                    <p data-reveal className="max-w-xl font-display text-2xl font-bold text-foreground">
                        {t.notScheduled}
                    </p>
                ) : view === "countdown" ? (
                    <>
                        <h1
                            data-reveal
                            className="font-display text-[clamp(2rem,5vw,3.5rem)] font-bold tracking-tight text-foreground"
                        >
                            {t.countdownTitle}
                        </h1>
                        <div data-reveal-group className="grid w-full grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
                            {units.map((unit) => (
                                <div key={unit.key} data-reveal className="border-2 border-border bg-card p-4 sm:p-6">
                                    <span className="block font-display text-[clamp(3.5rem,11vw,9rem)] font-bold leading-none tracking-tighter text-primary tabular-nums">
                                        {unit.value}
                                    </span>
                                    <span className="mt-3 block font-display text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">
                                        {unit.label}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </>
                ) : view === "reveal" && content ? (
                    <div className="flex flex-col items-center gap-6">
                        <p
                            data-reveal
                            className="font-display text-sm font-semibold uppercase tracking-[0.3em] text-primary"
                        >
                            {t.live}
                        </p>
                        <h1
                            data-reveal
                            className="max-w-5xl font-display text-[clamp(3rem,9vw,7.5rem)] font-bold leading-[0.9] tracking-tighter text-foreground"
                        >
                            {content.headline}
                        </h1>
                        {content.subtitle && (
                            <p
                                data-reveal
                                className="max-w-3xl text-[clamp(1.1rem,2.5vw,1.75rem)] font-medium leading-snug text-foreground/80"
                            >
                                {content.subtitle}
                            </p>
                        )}
                        {content.detail && (
                            <p
                                data-reveal
                                className="max-w-2xl whitespace-pre-line text-base leading-7 text-muted-foreground"
                            >
                                {content.detail}
                            </p>
                        )}
                    </div>
                ) : (
                    <p data-reveal className="font-display text-2xl font-bold text-foreground">
                        {t.waitingForReveal}
                    </p>
                )}

                {pollFailed && (
                    <p role="status" className="text-xs font-medium text-muted-foreground">
                        {t.pollError}
                    </p>
                )}
            </div>
        </main>
    );
}
