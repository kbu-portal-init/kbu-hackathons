"use client";

import { useEffect, useState } from "react";
import { KickoffNetworkBackground } from "@/components/kickoff-network-background";
import type { CreditCategoryDTO } from "@/lib/contracts/credits";

const SPEED_PX_PER_SEC = 45; // credits roll speed
const HOLD_AT_END_MS = 5000; // wait at the bottom before restarting
const HOLD_AT_START_MS = 2500; // wait at the top before rolling again
const FEATURED_CREDIT = {
    role: "Vice President",
    name: "Dr Suwat Suwandee",
};

function isInteractiveTarget(target: EventTarget | null) {
    if (!(target instanceof HTMLElement)) return false;
    return target.isContentEditable || ["BUTTON", "INPUT", "TEXTAREA", "SELECT", "A"].includes(target.tagName);
}

export function CreditsPageContent({ categories }: { categories: CreditCategoryDTO[] }) {
    const [paused, setPaused] = useState(false);
    const [reducedMotion, setReducedMotion] = useState(false);

    // Honor prefers-reduced-motion: start paused and keep it paused
    useEffect(() => {
        const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
        const update = () => {
            setReducedMotion(preference.matches);
            if (preference.matches) setPaused(true);
        };
        update();
        preference.addEventListener("change", update);
        return () => preference.removeEventListener("change", update);
    }, []);

    // Space bar toggles pause/resume
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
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
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, []);

    // Movie-credits auto scroll
    useEffect(() => {
        if (paused) return;

        const root = document.documentElement;
        const previousBehavior = root.style.scrollBehavior;
        // Smooth scrolling in global CSS would fight every per-frame scrollTo call
        root.style.scrollBehavior = "auto";

        let frame = 0;
        let last = 0;
        // Keep the position as a float: window.scrollY is rounded by the browser,
        // so adding ~0.7px per frame to it would never move the page.
        let position = window.scrollY;
        let holdUntil = 0;
        let restartTimer: number | undefined;

        const tick = (time: number) => {
            if (!last) last = time;
            const delta = Math.min((time - last) / 1000, 0.1); // avoid jumps after tab sleep
            last = time;

            if (holdUntil && time < holdUntil) {
                frame = window.requestAnimationFrame(tick);
                return;
            }
            holdUntil = 0;

            const maxScroll = root.scrollHeight - window.innerHeight;

            // Resync if the user scrolled manually (wheel, touch, scrollbar)
            if (Math.abs(window.scrollY - position) > 2) {
                position = window.scrollY;
            }

            if (maxScroll > 0) {
                if (position >= maxScroll - 1) {
                    // Reached the end: hold, then restart from the top
                    holdUntil = time + HOLD_AT_END_MS;
                    position = 0;
                    restartTimer = window.setTimeout(() => {
                        window.scrollTo({ top: 0, behavior: "instant" });
                        holdUntil = performance.now() + HOLD_AT_START_MS;
                    }, HOLD_AT_END_MS);
                } else {
                    position = Math.min(position + delta * SPEED_PX_PER_SEC, maxScroll);
                    window.scrollTo({ top: position, behavior: "instant" });
                }
            }

            frame = window.requestAnimationFrame(tick);
        };

        frame = window.requestAnimationFrame(tick);
        return () => {
            window.cancelAnimationFrame(frame);
            if (restartTimer !== undefined) window.clearTimeout(restartTimer);
            root.style.scrollBehavior = previousBehavior;
        };
    }, [paused]);

    return (
        <main className="relative min-h-dvh bg-background text-foreground">
            <KickoffNetworkBackground />

            <header className="sticky top-0 z-20 flex h-18 items-center justify-between bg-primary px-6 text-primary-foreground sm:px-12">
                <span className="font-display text-lg font-bold">KBU HACKATHON 2026</span>
                <span className="font-display text-sm font-semibold tracking-[0.14em]">CREDITS</span>
            </header>

            <div className="relative z-10 px-6 sm:px-12">
                <div className="mx-auto flex max-w-4xl flex-col items-center justify-start text-center">
                    {/* Opening spacer: credits start below the fold and roll up like a film */}
                    <div className="h-[55dvh]" aria-hidden />

                    <p className="font-display text-xs font-semibold tracking-[0.22em] text-primary">
                        HACKATHON CREDITS
                    </p>
                    <section
                        className="mt-16 border-y-2 border-primary/30 py-10 sm:py-14"
                        aria-labelledby="featured-credit"
                    >
                        <h1
                            id="featured-credit"
                            className="mt-4 font-display text-5xl font-bold leading-[0.95] tracking-tight text-foreground sm:text-7xl"
                        >
                            {FEATURED_CREDIT.role}
                        </h1>
                        <p className="mt-5 text-xl font-semibold text-muted-foreground sm:text-2xl">
                            {FEATURED_CREDIT.name}
                        </p>
                    </section>

                    <div className="mt-24 w-full space-y-24">
                        {categories.length === 0 ? (
                            <p className="text-muted-foreground">Credits will be announced soon.</p>
                        ) : (
                            categories.map((category) => (
                                <section key={category.id} className="text-center">
                                    <h2 className="font-display text-sm font-semibold tracking-[0.2em] text-primary">
                                        {category.name.toUpperCase()}
                                    </h2>
                                    <div className="mt-8 space-y-6">
                                        {category.members.length === 0 ? (
                                            <p className="text-sm text-muted-foreground">—</p>
                                        ) : (
                                            category.members.map((member) => (
                                                <div key={member.id} className="flex flex-col items-center">
                                                    <p className="font-display text-2xl font-bold leading-tight text-foreground sm:text-4xl">
                                                        {member.name}
                                                    </p>
                                                    {member.role ? (
                                                        <p className="mt-2 text-base text-muted-foreground sm:text-lg">
                                                            {member.role}
                                                        </p>
                                                    ) : null}
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </section>
                            ))
                        )}
                    </div>

                    <p className="mt-32 font-display text-sm font-semibold tracking-[0.18em] text-muted-foreground">
                        KBU HACKATHON 2026
                    </p>

                    {/* Closing spacer: lets the last line roll fully off screen */}
                    <div className="h-[45dvh]" aria-hidden />
                </div>
            </div>

            <footer className="sticky bottom-0 z-20 flex items-center justify-between gap-3 bg-primary px-6 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-primary-foreground sm:px-12">
                <span className="font-display text-sm">
                    {reducedMotion ? "Reduced motion on" : paused ? "Paused" : "Rolling"}
                </span>
                <button
                    type="button"
                    className="font-display text-sm font-semibold underline-offset-4 hover:underline"
                    onClick={() => setPaused((value) => !value)}
                >
                    {paused ? "Resume" : "Pause"}
                </button>
            </footer>
        </main>
    );
}
