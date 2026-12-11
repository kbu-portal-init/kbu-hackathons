"use client";

import { Maximize, Pause, Play, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { TeamLogo } from "@/components/team-logo";
import { Button } from "@/components/ui/button";
import type { PitchTeamDTO } from "@/lib/contracts/pitch-day";
import { isStageFooterShortcut } from "@/lib/utils/kickoff-footer-shortcut";

export function PitchOrderFullscreen({ teams, disabled }: { teams: PitchTeamDTO[]; disabled?: boolean }) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const listRef = useRef<HTMLElement>(null);
    const enteredFullscreen = useRef(false);
    const [open, setOpen] = useState(false);
    const [paused, setPaused] = useState(false);
    const [overflowing, setOverflowing] = useState(false);
    const [footerVisible, setFooterVisible] = useState(false);

    function show() {
        const dialog = dialogRef.current;
        if (!dialog) return;
        setPaused(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
        setFooterVisible(false);
        setOpen(true);
        dialog.showModal();
        if (listRef.current) listRef.current.scrollTop = 0;
        if (dialog.requestFullscreen) {
            void dialog.requestFullscreen().catch(() => {
                // The modal already fills the viewport when fullscreen is unavailable.
            });
        }
    }

    function close() {
        if (document.fullscreenElement === dialogRef.current) {
            void document.exitFullscreen().catch(() => {});
        }
        dialogRef.current?.close();
        setOpen(false);
        setFooterVisible(false);
    }

    useEffect(() => {
        if (!open) return;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const media = window.matchMedia("(prefers-reduced-motion: reduce)");
        const onMotionChange = () => {
            if (media.matches) setPaused(true);
        };
        const onFullscreenChange = () => {
            if (document.fullscreenElement === dialogRef.current) enteredFullscreen.current = true;
            else if (enteredFullscreen.current) {
                enteredFullscreen.current = false;
                dialogRef.current?.close();
                setOpen(false);
            }
        };
        document.addEventListener("fullscreenchange", onFullscreenChange);
        media.addEventListener("change", onMotionChange);
        const onKeyDown = (event: KeyboardEvent) => {
            if (!isStageFooterShortcut(event)) return;
            event.preventDefault();
            setFooterVisible((visible) => !visible);
        };
        window.addEventListener("keydown", onKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener("fullscreenchange", onFullscreenChange);
            media.removeEventListener("change", onMotionChange);
            window.removeEventListener("keydown", onKeyDown);
            enteredFullscreen.current = false;
        };
    }, [open]);

    useEffect(() => {
        const list = listRef.current;
        if (!open || !list) return;
        const measure = () => setOverflowing(list.scrollHeight > list.clientHeight + 1);
        const observer = new ResizeObserver(measure);
        observer.observe(list);
        if (list.firstElementChild) observer.observe(list.firstElementChild);
        measure();
        return () => observer.disconnect();
    }, [open]);

    useEffect(() => {
        const list = listRef.current;
        if (!open || paused || !overflowing || !list) return;
        let frame = 0;
        let previous = performance.now();
        let holdUntil = previous + 2000;
        let position = list.scrollTop;
        let atBottom = false;
        const tick = (now: number) => {
            const delta = Math.min(now - previous, 50);
            previous = now;
            if (!document.hidden && now >= holdUntil) {
                if (atBottom) {
                    position = 0;
                    list.scrollTop = 0;
                    atBottom = false;
                    holdUntil = now + 2000;
                } else {
                    const maximum = Math.max(0, list.scrollHeight - list.clientHeight);
                    position = Math.min(maximum, position + (delta * 28) / 1000);
                    list.scrollTop = position;
                    if (position >= maximum) {
                        atBottom = true;
                        holdUntil = now + 3000;
                    }
                }
            }
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [open, paused, overflowing]);

    return (
        <>
            <Button variant="outline" size="sm" onClick={show} disabled={disabled || teams.length === 0}>
                <Maximize /> Fullscreen
            </Button>
            <dialog
                ref={dialogRef}
                aria-labelledby="pitch-order-heading"
                onCancel={close}
                onClose={() => setOpen(false)}
                className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-background p-0 text-foreground backdrop:bg-background"
            >
                <div className="flex h-full flex-col">
                    <header className="flex shrink-0 flex-wrap items-center justify-between gap-4 px-6 py-5 sm:px-12">
                        <div>
                            <h2
                                id="pitch-order-heading"
                                className="font-display text-3xl font-bold uppercase sm:text-5xl"
                            >
                                Live sequence
                            </h2>
                            <p className="mt-2 text-muted-foreground">{teams.length} teams · Pitch order</p>
                        </div>
                    </header>
                    <section
                        ref={listRef}
                        // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard users need to focus and scroll this region.
                        tabIndex={0}
                        aria-label="Ordered teams"
                        onWheel={() => setPaused(true)}
                        onTouchStart={() => setPaused(true)}
                        onKeyDown={(event) => {
                            if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(event.key))
                                setPaused(true);
                        }}
                        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-10 focus-visible:outline-2 focus-visible:outline-ring sm:px-12"
                    >
                        <ol className="space-y-3">
                            {teams.map((team, index) => (
                                <li key={team.id} className="flex items-center gap-4 bg-card p-5 sm:gap-6 sm:p-7">
                                    <span className="w-12 shrink-0 font-display text-3xl font-bold tabular-nums text-primary sm:w-16 sm:text-5xl">
                                        {index + 1}
                                    </span>
                                    <TeamLogo imageUrl={team.imageUrl} name={team.displayName} size="large" />
                                    <div className="min-w-0">
                                        <p className="break-words font-display text-2xl font-bold uppercase sm:text-4xl">
                                            {team.displayName}
                                        </p>
                                        <p className="mt-2 break-words text-base text-muted-foreground sm:text-xl">
                                            {team.projectTitle}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </section>
                    <footer
                        hidden={!footerVisible}
                        className="flex shrink-0 flex-wrap items-center justify-end gap-3 border-t-2 border-border bg-card/95 px-6 py-4 backdrop-blur sm:px-12"
                    >
                        <div className="flex flex-wrap gap-2">
                            {overflowing ? (
                                <Button
                                    variant="outline"
                                    onClick={() => setPaused((value) => !value)}
                                    aria-pressed={paused}
                                >
                                    {paused ? <Play /> : <Pause />} {paused ? "Resume" : "Pause"}
                                </Button>
                            ) : null}
                            <Button variant="outline" onClick={close}>
                                <X /> Exit fullscreen
                            </Button>
                        </div>
                    </footer>
                </div>
            </dialog>
        </>
    );
}
