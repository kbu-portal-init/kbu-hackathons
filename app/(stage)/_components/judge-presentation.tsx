"use client";
import { Pause, Play, Volume2 } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { KickoffNetworkBackground } from "@/components/kickoff-network-background";
import { Button } from "@/components/ui/button";
import type { JudgeDTO } from "@/lib/contracts/judges";

const TRANSITION_MS = 520;
const THEMES = [
    { id: "launch", label: "Launch", swatch: "bg-orange-500", audioSrc: "/audio/kickoff-beat.mp3" },
    {
        id: "midnight",
        label: "Midnight",
        swatch: "bg-cyan-400",
        audioSrc: "/audio/orvien-electronic-corporate-612068.mp3",
    },
    {
        id: "afterhours",
        label: "Afterhours",
        swatch: "bg-violet-400",
        audioSrc: "/audio/atlasaudio-upbeat-corporate-636762.mp3",
    },
    {
        id: "victory",
        label: "Victory",
        swatch: "bg-amber-300",
        audioSrc: "/audio/331music-spirit-of-victory-595019.mp3",
    },
] as const;

function isInteractiveTarget(target: EventTarget | null) {
    if (!(target instanceof HTMLElement)) return false;
    return target.isContentEditable || ["BUTTON", "INPUT", "TEXTAREA", "SELECT", "A"].includes(target.tagName);
}

export function JudgePresentation({ judges }: { judges: JudgeDTO[] }) {
    const [index, setIndex] = useState(0);
    const [paused, setPaused] = useState(false);
    const [footerVisible, setFooterVisible] = useState(true);
    const [audioOn, setAudioOn] = useState(false);
    const [theme, setTheme] = useState(0);
    const [reducedMotion, setReducedMotion] = useState(false);
    const [motion, setMotion] = useState<"idle" | "next" | "previous">("idle");
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const transitionRef = useRef<number | null>(null);

    useEffect(() => {
        const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
        const update = () => setReducedMotion(preference.matches);
        update();
        preference.addEventListener("change", update);
        return () => preference.removeEventListener("change", update);
    }, []);

    const move = useCallback(
        (direction: 1 | -1) => {
            if (judges.length < 2 || motion !== "idle") return;
            if (reducedMotion) {
                setIndex((value) => (value + direction + judges.length) % judges.length);
                return;
            }
            setMotion(direction === 1 ? "next" : "previous");
            transitionRef.current = window.setTimeout(() => {
                setIndex((value) => (value + direction + judges.length) % judges.length);
                setMotion("idle");
                transitionRef.current = null;
            }, TRANSITION_MS);
        },
        [judges.length, motion, reducedMotion],
    );

    useEffect(() => {
        if (paused || judges.length < 2 || motion !== "idle") return;
        const timer = window.setInterval(() => move(1), 8000);
        return () => window.clearInterval(timer);
    }, [judges.length, motion, move, paused]);

    useEffect(
        () => () => {
            if (transitionRef.current !== null) window.clearTimeout(transitionRef.current);
            audioRef.current?.pause();
        },
        [],
    );

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "F8") {
                event.preventDefault();
                setFooterVisible((value) => !value);
            }
            if (
                event.key === " " &&
                !event.defaultPrevented &&
                !event.ctrlKey &&
                !event.metaKey &&
                !event.altKey &&
                !event.shiftKey &&
                !isInteractiveTarget(event.target)
            ) {
                event.preventDefault();
                setPaused((value) => !value);
            }
            if (event.key === "ArrowRight") move(1);
            if (event.key === "ArrowLeft") move(-1);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [move]);

    useEffect(() => {
        const audio = new Audio(THEMES[theme].audioSrc);
        audio.loop = true;
        audioRef.current = audio;
        if (audioOn && !paused) void audio.play().catch(() => setAudioOn(false));
        return () => {
            audio.pause();
            audio.src = "";
        };
    }, [audioOn, paused, theme]);

    if (!judges.length)
        return (
            <main className="flex min-h-dvh items-center justify-center p-8">
                <p>No judges have been added yet.</p>
            </main>
        );
    const judge = judges[index];
    const contentAnimation =
        motion === "next"
            ? "animate-[team-exit-left_520ms_ease-in_forwards]"
            : motion === "previous"
              ? "animate-[team-exit-right_520ms_ease-in_forwards]"
              : "animate-[team-enter_520ms_ease-out]";

    return (
        <main
            data-kickoff-theme={THEMES[theme].id}
            className="relative flex min-h-dvh flex-col bg-background text-foreground"
        >
            <KickoffNetworkBackground />
            <header className="sticky top-0 z-20 flex h-18 items-center justify-between bg-primary px-6 text-primary-foreground sm:px-12">
                <span className="font-display text-lg font-bold">KBU HACKATHON 2026</span>
                <span className="font-display text-sm font-semibold tracking-[0.14em]">MEET THE JUDGES</span>
            </header>
            <div className="relative z-10 flex flex-1 items-center p-8 sm:p-16">
                <div className="mx-auto w-full max-w-5xl">
                    <div className="mb-10 flex items-center justify-between font-display text-sm">
                        <span>
                            {String(index + 1).padStart(2, "0")} / {String(judges.length).padStart(2, "0")}
                        </span>
                    </div>
                    <div
                        key={judge.id + "-" + motion}
                        className={
                            "grid gap-10 " +
                            (judge.imageUrl ? "md:grid-cols-[minmax(16rem,32%)_1fr]" : "md:grid-cols-1") +
                            " md:items-center " +
                            contentAnimation
                        }
                    >
                        {judge.imageUrl ? (
                            <div className="aspect-square overflow-hidden border-2 border-border bg-accent">
                                <Image
                                    src={judge.imageUrl}
                                    alt={judge.name}
                                    width={800}
                                    height={800}
                                    unoptimized
                                    className="size-full object-cover"
                                />
                            </div>
                        ) : null}
                        <div className={judge.imageUrl ? "" : "max-w-3xl"}>
                            <h1 className="font-display text-5xl font-bold tracking-tight sm:text-8xl">{judge.name}</h1>
                            <p className="mt-5 text-2xl text-primary sm:text-3xl">{judge.position}</p>
                            <p className="mt-2 text-xl text-muted-foreground">{judge.organization}</p>
                        </div>
                    </div>
                </div>
            </div>
            {footerVisible ? (
                <footer className="sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-3 bg-primary px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-primary-foreground sm:px-6">
                    <span className="font-display text-sm">{paused ? "Paused" : "Playing"}</span>
                    <div className="flex flex-wrap gap-2">
                        <Button
                            variant="outline"
                            className="min-h-11 border-2 border-transparent bg-transparent px-2 text-primary-foreground hover:border-primary-foreground/40 hover:bg-primary-foreground/10 hover:text-primary-foreground sm:min-h-9"
                            onClick={() => setPaused((value) => !value)}
                        >
                            {paused ? <Play /> : <Pause />}
                            {paused ? "Resume" : "Pause"}
                        </Button>
                        <fieldset
                            aria-label="Presentation theme"
                            className="flex items-center border-2 border-primary-foreground/35"
                        >
                            {THEMES.map((option, themeIndex) => (
                                <button
                                    key={option.id}
                                    type="button"
                                    aria-label={"Theme: " + option.label}
                                    aria-pressed={theme === themeIndex}
                                    onClick={() => {
                                        setTheme(themeIndex);
                                        setAudioOn(true);
                                    }}
                                    className={
                                        "inline-flex min-h-11 min-w-11 items-center justify-center border-r-2 border-primary-foreground/35 px-2 last:border-r-0 sm:min-h-9 " +
                                        (theme === themeIndex
                                            ? "bg-primary-foreground text-primary"
                                            : "text-primary-foreground hover:bg-primary-foreground/10")
                                    }
                                >
                                    <span
                                        aria-hidden="true"
                                        className={"size-3 border border-current " + option.swatch}
                                    />
                                </button>
                            ))}
                        </fieldset>
                        <Button
                            variant="outline"
                            className="min-h-11 border-2 border-transparent bg-transparent px-2 text-primary-foreground hover:border-primary-foreground/40 hover:bg-primary-foreground/10 hover:text-primary-foreground sm:min-h-9"
                            onClick={() => setAudioOn((value) => !value)}
                        >
                            <Volume2 />
                            {audioOn ? "Audio on" : "Audio off"}
                        </Button>
                        <Button
                            variant="outline"
                            className="min-h-11 border-2 border-transparent bg-transparent px-2 text-primary-foreground hover:border-primary-foreground/40 hover:bg-primary-foreground/10 hover:text-primary-foreground sm:min-h-9"
                            onClick={() => move(1)}
                        >
                            Next judge
                        </Button>
                    </div>
                </footer>
            ) : null}
        </main>
    );
}
