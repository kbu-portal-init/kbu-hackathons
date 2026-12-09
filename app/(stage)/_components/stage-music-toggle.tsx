"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

export function StageMusicToggle({
    locale,
    volume = 1,
    audioSrc = "/audio/kickoff-beat.mp3",
    className,
}: {
    locale: Locale;
    volume?: number;
    audioSrc?: string;
    className?: string;
}) {
    const t = getMessages(locale).common;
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
        audio.src = audioSrc;
        audio.load();
        if (!shouldResume) return;

        setPending(true);
        void audio
            .play()
            .then(() => {
                setPlaying(true);
            })
            .catch(() => {
                desiredPlayingRef.current = false;
                setPlaying(false);
            })
            .finally(() => setPending(false));
    }, [audioSrc]);

    async function toggle() {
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
            await audio.play();
            desiredPlayingRef.current = true;
            setPlaying(true);
        } catch {
            desiredPlayingRef.current = false;
            setPlaying(false);
        } finally {
            setPending(false);
        }
    }

    return (
        <>
            {/* biome-ignore lint/a11y/useMediaCaption: decorative background music, no speech content */}
            <audio
                ref={audioRef}
                src={audioSrc}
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
                aria-label={playing ? t.musicOn : t.musicOff}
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
                <span className="sr-only sm:not-sr-only">{playing ? t.musicOn : t.musicOff}</span>
            </button>
        </>
    );
}
