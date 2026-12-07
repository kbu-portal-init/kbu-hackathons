"use client";

import { Rocket } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { KickoffStageDTO } from "@/lib/contracts/kickoff";
import type { KickoffTeamProfileDTO } from "@/lib/contracts/teams";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages";
import { getKickoffCountdown } from "@/lib/utils/kickoff-countdown";
import { isKickoffFooterShortcut } from "@/lib/utils/kickoff-footer-shortcut";
import { StageFooter } from "../../_components/stage-footer";
import { KickoffTeamBubbles } from "./kickoff-team-bubbles";

type Props = {
    initialStage: KickoffStageDTO | null;
    initialProfilesVisible: boolean;
    locale: Locale;
    submissionDeadline: string | null;
    profilesEnabled: boolean;
    teamProfiles: KickoffTeamProfileDTO[];
    animationSeed: string;
    t: Messages["kickoff"];
};

const TICK_INTERVAL_MS = 1_000;
const POLL_INTERVAL_MS = 15_000;
const CONTENT_FETCH_RETRY_DELAY_MS = 2_000;
const MAX_CONTENT_FETCH_RETRIES = 3;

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

export function KickoffStage({
    initialStage,
    initialProfilesVisible,
    locale,
    submissionDeadline,
    profilesEnabled,
    teamProfiles,
    animationSeed,
    t,
}: Props) {
    const [stage, setStage] = useState<KickoffStageDTO | null>(initialStage);
    const [now, setNow] = useState<number | null>(null);
    const [pollFailed, setPollFailed] = useState(false);
    const [profilesVisible, setProfilesVisible] = useState(initialProfilesVisible);
    const [detailsVisible, setDetailsVisible] = useState(true);
    const [footerVisible, setFooterVisible] = useState(true);
    const containerRef = useRef<HTMLDivElement>(null);
    const contentFetchRef = useRef(false);
    const contentFetchSequenceRef = useRef<number | null>(null);
    const pollFailuresRef = useRef(0);
    const stageRequestSequenceRef = useRef(0);
    const lastAcceptedSequenceRef = useRef(0);

    // Local tick: drives the countdown and the exact reveal transition.
    useEffect(() => {
        setNow(Date.now());
        const id = setInterval(() => setNow(Date.now()), TICK_INTERVAL_MS);
        return () => clearInterval(id);
    }, []);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (!isKickoffFooterShortcut(event)) return;

            event.preventDefault();
            setFooterVisible((visible) => !visible);
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);

    // Poll: picks up schedule/content changes from the admin panel.
    useEffect(() => {
        const id = setInterval(() => {
            const requestSequence = ++stageRequestSequenceRef.current;
            void fetchStage().then((data) => {
                if (requestSequence <= lastAcceptedSequenceRef.current) return;
                if (data !== undefined) {
                    pollFailuresRef.current = 0;
                    setPollFailed(false);
                    lastAcceptedSequenceRef.current = requestSequence;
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
    const contentSignature = content ? JSON.stringify([content.headline, content.subtitle, content.detail]) : null;
    const hasStage = stage !== null;
    const hasContent = stage !== null && stage.content !== null;
    const revealAt = stage?.revealAt ?? null;

    // Local countdown crossed revealAt (or the server state lags): fetch content now
    // instead of waiting for the next poll.
    useEffect(() => {
        if (!revealed || !hasStage || hasContent || revealAt === null) return;

        let cancelled = false;
        let retryCount = 0;
        let retryTimer: number | undefined;

        const scheduleRetry = () => {
            if (cancelled || retryCount >= MAX_CONTENT_FETCH_RETRIES) return;
            retryCount += 1;
            retryTimer = window.setTimeout(() => {
                retryTimer = undefined;
                void fetchContent();
            }, CONTENT_FETCH_RETRY_DELAY_MS);
        };

        const fetchContent = async () => {
            if (cancelled || contentFetchRef.current) return;
            contentFetchRef.current = true;
            const requestSequence = ++stageRequestSequenceRef.current;
            contentFetchSequenceRef.current = requestSequence;

            const data = await fetchStage();
            if (contentFetchSequenceRef.current === requestSequence) {
                contentFetchRef.current = false;
                contentFetchSequenceRef.current = null;
            }

            if (cancelled) return;
            if (requestSequence <= lastAcceptedSequenceRef.current || data === undefined) {
                scheduleRetry();
                return;
            }

            lastAcceptedSequenceRef.current = requestSequence;
            setStage(data);
            if (data !== null && data.content === null) scheduleRetry();
        };

        void fetchContent();

        return () => {
            cancelled = true;
            if (retryTimer !== undefined) window.clearTimeout(retryTimer);

            const activeRequestSequence = contentFetchSequenceRef.current;
            if (activeRequestSequence !== null) {
                contentFetchRef.current = false;
                contentFetchSequenceRef.current = null;
                if (stageRequestSequenceRef.current === activeRequestSequence) {
                    stageRequestSequenceRef.current += 1;
                }
            }
        };
    }, [revealed, hasStage, hasContent, revealAt]);

    const view = stage === null ? "unscheduled" : !revealed ? "countdown" : content ? "reveal" : "waiting";
    const hasSupportingContent = Boolean(content?.subtitle || content?.detail);
    const deadlineCountdown = revealed ? getKickoffCountdown(submissionDeadline, now) : null;
    const previousViewRef = useRef<string | null>(null);
    const previousContentSignatureRef = useRef<string | null>(null);
    const previousDetailsVisibleRef = useRef<boolean | null>(null);

    // GSAP entrance for the current view, same data-reveal/fx-armed pattern as
    // components/scroll-fx.tsx, but timeline-on-mount (the stage does not scroll).
    useEffect(() => {
        const viewChanged = previousViewRef.current !== view;
        const contentChanged = previousContentSignatureRef.current !== contentSignature;
        const detailsVisibilityChanged = previousDetailsVisibleRef.current !== detailsVisible;
        previousViewRef.current = view;
        previousContentSignatureRef.current = contentSignature;
        previousDetailsVisibleRef.current = detailsVisible;

        const root = document.documentElement;
        const targets = containerRef.current?.querySelectorAll<HTMLElement>("[data-reveal]") ?? [];
        if (targets.length === 0) return;
        const contentTargets = containerRef.current?.querySelectorAll<HTMLElement>("[data-content-reveal]") ?? [];
        const detailsTargets = containerRef.current?.querySelectorAll<HTMLElement>("[data-details-reveal]") ?? [];
        const entranceTargets = viewChanged
            ? targets
            : contentChanged
              ? contentTargets
              : detailsVisibilityChanged && detailsVisible
                ? detailsTargets
                : [];
        if (entranceTargets.length === 0) return;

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
    }, [view, contentSignature, detailsVisible]);

    const remaining = view === "countdown" && now !== null ? Math.max(0, revealAtMs - now) : 0;
    const units = [
        { key: "days", value: now === null ? "--" : String(Math.floor(remaining / 86_400_000)), label: t.days },
        { key: "hours", value: now === null ? "--" : pad(Math.floor(remaining / 3_600_000) % 24), label: t.hours },
        { key: "minutes", value: now === null ? "--" : pad(Math.floor(remaining / 60_000) % 60), label: t.minutes },
        { key: "seconds", value: now === null ? "--" : pad(Math.floor(remaining / 1_000) % 60), label: t.seconds },
    ];

    const toggleProfiles = useCallback(() => {
        const nextVisible = !profilesVisible;
        setProfilesVisible(nextVisible);
        // biome-ignore lint/suspicious/noDocumentCookie: This kickoff-only preference must be available to the next server render.
        document.cookie = `kbu-kickoff-team-bubbles-v1=${nextVisible ? "shown" : "hidden"}; path=/kickoff; max-age=31536000; samesite=lax`;
    }, [profilesVisible]);

    const toggleDetails = useCallback(() => {
        setDetailsVisible((visible) => !visible);
    }, []);

    return (
        <>
            {profilesEnabled && profilesVisible && teamProfiles.length > 0 && (
                <KickoffTeamBubbles animationSeed={animationSeed} locale={locale} teams={teamProfiles} />
            )}
            <div aria-hidden="true" className="kickoff-ambient pointer-events-none fixed inset-0 z-0 overflow-hidden" />
            <main
                ref={containerRef}
                aria-keyshortcuts="F8"
                className="relative z-10 flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 pt-20 pb-24 text-center sm:pt-24 sm:pb-28"
            >
                <div className="relative z-10 flex w-full max-w-6xl flex-col items-center gap-10">
                    {view === "unscheduled" ? (
                        <p data-reveal className="max-w-xl font-display text-2xl font-bold text-foreground">
                            {t.notScheduled}
                        </p>
                    ) : view === "countdown" ? (
                        <>
                            <Rocket
                                aria-hidden="true"
                                data-reveal
                                className="kickoff-rocket-bob mx-auto size-8 text-primary sm:size-12"
                            />
                            <h1
                                data-reveal
                                className="font-display text-center text-[clamp(1.5rem,5vw,3.5rem)] font-bold tracking-tight text-foreground"
                            >
                                {t.countdownTitle}
                            </h1>
                            <div data-reveal-group className="grid w-full grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
                                {units.map((unit) => (
                                    <div
                                        key={unit.key}
                                        data-reveal
                                        className="border-2 border-border bg-card p-4 sm:p-6"
                                    >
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
                                data-content-reveal
                                className="max-w-5xl font-display text-[clamp(3rem,9vw,7.5rem)] font-bold leading-[0.9] tracking-tighter text-foreground"
                            >
                                {content.headline}
                            </h1>
                            {detailsVisible && content.subtitle && (
                                <p
                                    data-reveal
                                    data-content-reveal
                                    data-details-reveal
                                    className="max-w-3xl text-[clamp(1.1rem,2.5vw,1.75rem)] font-medium leading-snug text-foreground/80"
                                >
                                    {content.subtitle}
                                </p>
                            )}
                            {detailsVisible && content.detail && (
                                <p
                                    data-reveal
                                    data-content-reveal
                                    data-details-reveal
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

                    {deadlineCountdown && (
                        <div
                            className="w-full max-w-3xl border-2 border-primary/30 bg-card/90 px-3 py-3 sm:px-5 sm:py-4"
                            role="timer"
                            aria-label={
                                deadlineCountdown.status === "closed" ? t.submissionClosed : t.submissionCountdown
                            }
                        >
                            {deadlineCountdown.status === "closed" ? (
                                <p className="font-display text-sm font-bold uppercase tracking-[0.2em] text-primary sm:text-base">
                                    {t.submissionClosed}
                                </p>
                            ) : (
                                <>
                                    <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-primary sm:text-sm">
                                        {t.submissionCountdown}
                                    </p>
                                    <div
                                        className={`mt-2 grid ${deadlineCountdown.days > 0 ? "grid-cols-4" : "grid-cols-3"} gap-2 sm:mt-3 sm:gap-4`}
                                    >
                                        {[
                                            { key: "days", value: deadlineCountdown.days, label: t.days },
                                            { key: "hours", value: deadlineCountdown.hours, label: t.hours },
                                            { key: "minutes", value: deadlineCountdown.minutes, label: t.minutes },
                                            { key: "seconds", value: deadlineCountdown.seconds, label: t.seconds },
                                        ]
                                            .filter((unit) => unit.key !== "days" || unit.value > 0)
                                            .map((unit) => (
                                                <div key={unit.key} className="min-w-0">
                                                    <span className="block font-display text-[clamp(1.5rem,6vw,3rem)] font-bold leading-none tracking-tighter text-foreground tabular-nums">
                                                        {unit.key === "days" ? unit.value : pad(unit.value)}
                                                    </span>
                                                    <span className="mt-1 block truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground sm:text-xs sm:tracking-[0.2em]">
                                                        {unit.label}
                                                    </span>
                                                </div>
                                            ))}
                                    </div>
                                </>
                            )}
                        </div>
                    )}

                    {pollFailed && (
                        <p role="status" className="text-xs font-medium text-muted-foreground">
                            {t.pollError}
                        </p>
                    )}
                </div>
            </main>
            {footerVisible && (
                <StageFooter
                    locale={locale}
                    profilesEnabled={profilesEnabled && teamProfiles.length > 0}
                    profilesVisible={profilesVisible}
                    onToggleProfiles={toggleProfiles}
                    detailsEnabled={revealed && hasSupportingContent}
                    detailsVisible={detailsVisible}
                    onToggleDetails={toggleDetails}
                />
            )}
        </>
    );
}
