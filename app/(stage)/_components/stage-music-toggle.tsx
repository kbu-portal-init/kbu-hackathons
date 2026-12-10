"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

export function StageMusicToggle({
    locale,
    volume = 1,
    className,
    src = "/audio/kickoff-beat.mp3",
    showLabel = false,
    keyboardShortcut,
}: {
    locale: Locale;
    volume?: number;
    className?: string;
    src?: string;
    showLabel?: boolean;
    keyboardShortcut?: string;
}) {
    const t = getMessages(locale).common;
    const audioRef = useRef<HTMLAudioElement>(null);
    const [playing, setPlaying] = useState(false);
    const [pending, setPending] = useState(false);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;
        audio.volume = volume;
        return () => audio.pause();
    }, [volume]);

    const toggle = useCallback(async () => {
        const audio = audioRef.current;
        if (!audio || pending) return;

        if (playing) {
            audio.pause();
            setPlaying(false);
            return;
        }

        try {
            setPending(true);
            await audio.play();
            setPlaying(true);
        } catch {
            setPlaying(false);
        } finally {
            setPending(false);
        }
    }, [pending, playing]);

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

    return (
        <>
            {/* biome-ignore lint/a11y/useMediaCaption: decorative background music, no speech content */}
            <audio
                ref={audioRef}
                src={src}
                loop
                preload="none"
                onPause={() => setPlaying(false)}
                onError={() => setPlaying(false)}
            />
            <button
                type="button"
                disabled={pending}
                aria-pressed={playing}
                aria-keyshortcuts={keyboardShortcut}
                aria-label={playing ? t.musicOn : t.musicOff}
                title={playing ? t.musicOn : t.musicOff}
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
                <span className={showLabel ? undefined : "sr-only sm:not-sr-only"}>
                    {playing ? t.musicOn : t.musicOff}
                </span>
            </button>
        </>
    );
}
