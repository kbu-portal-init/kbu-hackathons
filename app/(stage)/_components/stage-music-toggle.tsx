"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

const STAGE_MUSIC_PLAY_EVENT = "kbu-stage-music-play";

type StageMusicPlayDetail = {
    group: string;
    id: string;
};

function announceExclusivePlay(group: string | undefined, id: string | undefined) {
    if (!group || !id) return;

    window.dispatchEvent(
        new CustomEvent<StageMusicPlayDetail>(STAGE_MUSIC_PLAY_EVENT, {
            detail: { group, id },
        }),
    );
}

export function StageMusicToggle({
    locale,
    volume = 1,
    audioSrc,
    src,
    className,
    label,
    showLabel = false,
    keyboardShortcut,
    exclusiveGroup,
    exclusiveId,
}: {
    locale: Locale;
    volume?: number;
    audioSrc?: string;
    src?: string;
    className?: string;
    label?: string;
    showLabel?: boolean;
    keyboardShortcut?: string;
    exclusiveGroup?: string;
    exclusiveId?: string;
}) {
    const t = getMessages(locale).common;
    const resolvedAudioSrc = audioSrc ?? src ?? "/audio/kickoff-beat.mp3";
    const audioRef = useRef<HTMLAudioElement>(null);
    const desiredPlayingRef = useRef(false);
    const [playing, setPlaying] = useState(false);
    const [pending, setPending] = useState(false);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;
        audio.volume = volume;
    }, [volume]);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;

        const shouldResume = desiredPlayingRef.current;
        audio.pause();
        audio.src = resolvedAudioSrc;
        audio.load();
        if (!shouldResume) return;

        setPending(true);
        announceExclusivePlay(exclusiveGroup, exclusiveId);
        void audio
            .play()
            .then(() => {
                desiredPlayingRef.current = true;
                setPlaying(true);
            })
            .catch(() => {
                desiredPlayingRef.current = false;
                setPlaying(false);
            })
            .finally(() => setPending(false));
    }, [exclusiveGroup, exclusiveId, resolvedAudioSrc]);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio || !exclusiveGroup || !exclusiveId) return;

        const handleExclusivePlay = (event: Event) => {
            const detail = (event as CustomEvent<StageMusicPlayDetail>).detail;
            if (detail?.group !== exclusiveGroup || detail.id === exclusiveId) return;

            audio.pause();
            desiredPlayingRef.current = false;
            setPlaying(false);
        };

        window.addEventListener(STAGE_MUSIC_PLAY_EVENT, handleExclusivePlay);
        return () => window.removeEventListener(STAGE_MUSIC_PLAY_EVENT, handleExclusivePlay);
    }, [exclusiveGroup, exclusiveId]);

    const toggle = useCallback(async () => {
        const audio = audioRef.current;
        if (!audio || pending) return;

        if (playing) {
            audio.pause();
            desiredPlayingRef.current = false;
            setPlaying(false);
            return;
        }

        try {
            setPending(true);
            announceExclusivePlay(exclusiveGroup, exclusiveId);
            await audio.play();
            desiredPlayingRef.current = true;
            setPlaying(true);
        } catch {
            desiredPlayingRef.current = false;
            setPlaying(false);
        } finally {
            setPending(false);
        }
    }, [exclusiveGroup, exclusiveId, pending, playing]);

    useEffect(() => {
        if (!keyboardShortcut) return;

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key !== keyboardShortcut) return;
            event.preventDefault();
            void toggle();
        }

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [keyboardShortcut, toggle]);

    const musicLabel = playing ? t.musicOn : t.musicOff;
    const accessibleLabel = label ? `${label}: ${musicLabel}` : musicLabel;

    return (
        <>
            {/* biome-ignore lint/a11y/useMediaCaption: decorative background music, no speech content */}
            <audio
                ref={audioRef}
                src={resolvedAudioSrc}
                loop
                preload="none"
                onPause={() => {
                    if (!pending) setPlaying(false);
                }}
                onError={() => {
                    desiredPlayingRef.current = false;
                    setPlaying(false);
                }}
            />
            <button
                type="button"
                disabled={pending}
                aria-pressed={playing}
                aria-keyshortcuts={keyboardShortcut}
                aria-label={accessibleLabel}
                title={accessibleLabel}
                onClick={() => void toggle()}
                className={
                    className ??
                    "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 border-2 border-transparent px-2 font-display text-xs font-semibold text-primary-foreground transition-colors hover:border-primary-foreground/40 hover:bg-primary-foreground/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground sm:min-h-9 sm:min-w-0 sm:justify-start sm:text-sm"
                }
            >
                {playing ? (
                    <Volume2 aria-hidden="true" className="size-4" />
                ) : (
                    <VolumeX aria-hidden="true" className="size-4" />
                )}
                <span className={showLabel ? undefined : "sr-only sm:not-sr-only"}>{accessibleLabel}</span>
            </button>
        </>
    );
}
