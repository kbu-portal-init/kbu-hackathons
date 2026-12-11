"use client";

import { Pause, Play, Volume2 } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { KickoffNetworkBackground } from "@/components/kickoff-network-background";
import { TeamPhoto } from "@/components/team-photo";
import { Button } from "@/components/ui/button";
import type { PresentationTeamDTO } from "@/lib/contracts/judges";

const TRANSITION_MS = 520;
const AUDIO_TRACKS = [
    { label: "Kickoff beat", src: "/audio/kickoff-beat.mp3" },
    { label: "Atlas upbeat", src: "/audio/atlasaudio-upbeat-corporate-636762.mp3" },
    { label: "Orvien electronic", src: "/audio/orvien-electronic-corporate-612068.mp3" },
    { label: "Spirit of victory", src: "/audio/331music-spirit-of-victory-595019.mp3" },
] as const;
const STAGE_THEMES = [
    { id: "launch", label: "Launch", swatch: "bg-orange-500", audioIndex: 0 },
    { id: "midnight", label: "Midnight", swatch: "bg-cyan-400", audioIndex: 2 },
    { id: "afterhours", label: "Afterhours", swatch: "bg-violet-400", audioIndex: 1 },
    { id: "victory", label: "Victory", swatch: "bg-amber-300", audioIndex: 3 },
] as const;

function isInteractiveTarget(target: EventTarget | null) {
    if (!(target instanceof HTMLElement)) return false;
    return target.isContentEditable || ["BUTTON", "INPUT", "TEXTAREA", "SELECT", "A"].includes(target.tagName);
}

export function TeamPresentation({
    teams,
    management = false,
}: {
    teams: PresentationTeamDTO[];
    management?: boolean;
}) {
    const [index, setIndex] = useState(0);
    const [paused, setPaused] = useState(false);
    const [footerVisible, setFooterVisible] = useState(true);
    const [audioOn, setAudioOn] = useState(false);
    const [audioTrack, setAudioTrack] = useState(0);
    const [theme, setTheme] = useState(0);
    const [reducedMotion, setReducedMotion] = useState(false);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const [transitionId, setTransitionId] = useState<number | null>(null);
    const [motion, setMotion] = useState<"idle" | "next" | "previous">("idle");

    useEffect(() => {
        const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
        const update = () => setReducedMotion(preference.matches);
        update();
        preference.addEventListener("change", update);
        return () => preference.removeEventListener("change", update);
    }, []);

    const move = useCallback(
        (direction: 1 | -1) => {
            if (teams.length < 2 || motion !== "idle") return;
            if (reducedMotion) {
                setIndex((value) => (value + direction + teams.length) % teams.length);
                return;
            }
            setMotion(direction === 1 ? "next" : "previous");
            const nextTransitionId = window.setTimeout(() => {
                setIndex((value) => (value + direction + teams.length) % teams.length);
                setMotion("idle");
                setTransitionId(null);
            }, TRANSITION_MS);
            setTransitionId(nextTransitionId);
        },
        [motion, reducedMotion, teams.length],
    );

    useEffect(() => {
        if (paused || teams.length < 2 || motion !== "idle") return;
        const timer = window.setInterval(() => move(1), 8000);
        return () => window.clearInterval(timer);
    }, [paused, teams.length, motion, move]);

    useEffect(
        () => () => {
            if (transitionId !== null) window.clearTimeout(transitionId);
        },
        [transitionId],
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
        const audio = new Audio(AUDIO_TRACKS[audioTrack].src);
        audio.loop = true;
        audio.volume = 1;
        audioRef.current = audio;
        return () => {
            audio.pause();
            audio.src = "";
        };
    }, [audioTrack]);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;
        const expectedSource = new URL(AUDIO_TRACKS[audioTrack].src, window.location.href).href;
        if (audio.src !== expectedSource) return;
        if (audioOn && !paused) {
            void audio.play().catch(() => setAudioOn(false));
        } else {
            audio.pause();
        }
    }, [audioOn, audioTrack, paused]);

    if (!teams.length)
        return (
            <p className="border-2 border-dashed border-border p-12 text-center text-muted-foreground">
                No approved teams are ready to display.
            </p>
        );
    const team = teams[index];
    const contentAnimation = `team-transition ${
        motion === "next"
            ? "animate-[team-exit-left_520ms_ease-in_forwards]"
            : motion === "previous"
              ? "animate-[team-exit-right_520ms_ease-in_forwards]"
              : "animate-[team-enter_520ms_ease-out]"
    }`;

    return (
        <section
            data-kickoff-theme={STAGE_THEMES[theme].id}
            className={`${management ? "border-2 border-border bg-card text-card-foreground" : "relative min-h-dvh bg-background text-foreground"} flex flex-col`}
        >
            {!management ? <KickoffNetworkBackground /> : null}
            {!management ? (
                <header className="sticky top-0 z-20 flex h-18 items-center justify-between bg-primary px-6 text-primary-foreground sm:px-12">
                    <span className="font-display text-lg font-bold">KBU HACKATHON 2026</span>
                    <span className="font-display text-sm font-semibold tracking-[0.14em]">MEET THE TEAMS</span>
                </header>
            ) : null}
            <div className={`${management ? "p-6" : "flex flex-1 items-center p-8 sm:p-16"} w-full`}>
                <div className="relative z-10 mx-auto w-full max-w-7xl">
                    <div className="mb-10 flex items-center justify-between">
                        <p className="font-display text-sm">
                            {String(index + 1).padStart(2, "0")} / {String(teams.length).padStart(2, "0")}
                        </p>
                    </div>
                    <div key={`${team.id}-${motion}`} className={contentAnimation}>
                        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-12">
                            <div className="relative order-1 w-full">
                                <div
                                    className="absolute inset-0 translate-x-2 translate-y-2 border-2 border-black bg-black"
                                    aria-hidden="true"
                                />
                                <div className="relative aspect-video overflow-hidden border-2 border-black bg-background p-2.5">
                                    <TeamPhoto
                                        imageUrl={team.teamImageUrl}
                                        logoUrl={team.imageUrl}
                                        name={team.name}
                                        sizes="(min-width: 1024px) 60vw, 100vw"
                                        priority={index === 0}
                                        placeholder={
                                            <div className="flex h-full items-center justify-center bg-primary p-8 text-center text-primary-foreground">
                                                <span className="font-display text-5xl font-black uppercase leading-none sm:text-7xl">
                                                    Team
                                                </span>
                                            </div>
                                        }
                                    />
                                </div>
                            </div>
                            <div className="order-2 min-w-0">
                                <h1 className="text-pretty wrap-break-word font-display text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
                                    {team.name}
                                </h1>
                                <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                                    {team.members.map((member) => (
                                        <div
                                            key={member.id}
                                            className="flex items-center gap-3 border-2 border-border/30 bg-card/70 p-3 text-card-foreground"
                                        >
                                            {member.imageUrl ? (
                                                <Image
                                                    src={member.imageUrl}
                                                    alt=""
                                                    width={48}
                                                    height={48}
                                                    unoptimized
                                                    className="size-12 object-cover"
                                                />
                                            ) : (
                                                <div className="flex size-12 items-center justify-center bg-secondary font-display text-lg text-secondary-foreground">
                                                    {member.name.charAt(0)}
                                                </div>
                                            )}
                                            <div>
                                                <p className="font-semibold">{member.name}</p>
                                                <p className="text-sm text-muted-foreground">{member.role}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            {footerVisible || management ? (
                <footer className="sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-3 bg-primary px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-primary-foreground sm:px-6">
                    <span className="font-display text-sm">{paused ? "Paused" : "Playing"}</span>
                    <div className="flex flex-wrap gap-2">
                        <Button
                            variant="outline"
                            className="min-h-11 min-w-11 border-2 border-transparent bg-transparent px-2 text-primary-foreground hover:border-primary-foreground/40 hover:bg-primary-foreground/10 hover:text-primary-foreground sm:min-h-9"
                            onClick={() => setPaused((value) => !value)}
                        >
                            {paused ? <Play /> : <Pause />}
                            {paused ? "Resume" : "Pause"}
                        </Button>
                        <fieldset
                            aria-label="Presentation theme"
                            className="flex items-center border-2 border-primary-foreground/35"
                        >
                            {STAGE_THEMES.map((option, themeIndex) => (
                                <button
                                    key={option.id}
                                    type="button"
                                    aria-label={`Theme: ${option.label}`}
                                    aria-pressed={theme === themeIndex}
                                    title={option.label}
                                    onClick={() => {
                                        setTheme(themeIndex);
                                        setAudioTrack(option.audioIndex);
                                        setAudioOn(true);
                                    }}
                                    className={`inline-flex min-h-11 min-w-11 items-center justify-center border-r-2 border-primary-foreground/35 px-2 last:border-r-0 sm:min-h-9 ${theme === themeIndex ? "bg-primary-foreground text-primary" : "text-primary-foreground hover:bg-primary-foreground/10"}`}
                                >
                                    <span
                                        aria-hidden="true"
                                        className={`size-3 border border-current ${option.swatch}`}
                                    />
                                    <span className="sr-only">{option.label}</span>
                                </button>
                            ))}
                        </fieldset>
                        <Button
                            variant="outline"
                            className="min-h-11 min-w-11 border-2 border-transparent bg-transparent px-2 text-primary-foreground hover:border-primary-foreground/40 hover:bg-primary-foreground/10 hover:text-primary-foreground sm:min-h-9"
                            onClick={() => setAudioOn((value) => !value)}
                        >
                            <Volume2 />
                            {audioOn ? "Audio on" : "Audio off"}
                        </Button>
                        <Button
                            variant="outline"
                            className="min-h-11 min-w-11 border-2 border-transparent bg-transparent px-2 text-primary-foreground hover:border-primary-foreground/40 hover:bg-primary-foreground/10 hover:text-primary-foreground sm:min-h-9"
                            onClick={() => move(1)}
                        >
                            Next team
                        </Button>
                    </div>
                </footer>
            ) : null}
        </section>
    );
}
