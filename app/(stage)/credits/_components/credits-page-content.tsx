"use client";

import { useEffect, useRef, useState } from "react";
import { KickoffNetworkBackground } from "@/components/kickoff-network-background";
import type { CreditCategoryDTO } from "@/lib/contracts/credits";

function isInteractiveTarget(target: EventTarget | null) {
    if (!(target instanceof HTMLElement)) return false;
    return target.isContentEditable || ["BUTTON", "INPUT", "TEXTAREA", "SELECT", "A"].includes(target.tagName);
}

export function CreditsPageContent({ categories }: { categories: CreditCategoryDTO[] }) {
    const scrollRef = useRef<HTMLDivElement | null>(null);
    const [paused, setPaused] = useState(false);
    const [reducedMotion, setReducedMotion] = useState(false);

    useEffect(() => {
        const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
        const update = () => setReducedMotion(preference.matches);
        update();
        preference.addEventListener("change", update);
        return () => preference.removeEventListener("change", update);
    }, []);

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

    useEffect(() => {
        if (paused || reducedMotion) return;
        const el = scrollRef.current;
        if (!el) return;

        let frame = 0;
        let last = 0;
        const speed = 28; // px per second

        const tick = (time: number) => {
            if (!last) last = time;
            const delta = (time - last) / 1000;
            last = time;
            const maxScroll = el.scrollHeight - el.clientHeight;
            if (maxScroll > 0) {
                const next = el.scrollTop + delta * speed;
                el.scrollTop = next >= maxScroll - 1 ? 0 : next;
            }
            frame = window.requestAnimationFrame(tick);
        };

        frame = window.requestAnimationFrame(tick);
        return () => window.cancelAnimationFrame(frame);
    }, [paused, reducedMotion]);

    return (
        <main className="relative flex min-h-dvh flex-col bg-background text-foreground">
            <KickoffNetworkBackground />
            <header className="sticky top-0 z-20 flex h-18 items-center justify-between bg-primary px-6 text-primary-foreground sm:px-12">
                <span className="font-display text-lg font-bold">KBU HACKATHON 2026</span>
                <span className="font-display text-sm font-semibold tracking-[0.14em]">CREDITS</span>
            </header>

            <div ref={scrollRef} className="relative z-10 flex-1 overflow-y-auto px-6 py-16 sm:px-12">
                <div className="mx-auto flex min-h-full max-w-4xl flex-col items-center justify-start text-center">
                    <p className="font-display text-xs font-semibold tracking-[0.22em] text-primary">
                        HACKATHON CREDITS
                    </p>
                    <h1 className="mt-4 font-display text-5xl font-bold tracking-tight text-foreground sm:text-7xl">
                        Thank You
                    </h1>
                    <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
                        To everyone who made KBU Hackathon 2026 possible.
                    </p>

                    <div className="mt-16 w-full space-y-16 pb-24">
                        {categories.length === 0 ? (
                            <p className="text-muted-foreground">Credits will be announced soon.</p>
                        ) : (
                            categories.map((category) => (
                                <section key={category.id} className="text-center">
                                    <h2 className="font-display text-sm font-semibold tracking-[0.2em] text-primary">
                                        {category.name.toUpperCase()}
                                    </h2>
                                    <div className="mt-6 space-y-5">
                                        {category.members.length === 0 ? (
                                            <p className="text-sm text-muted-foreground">—</p>
                                        ) : (
                                            category.members.map((member) => (
                                                <div key={member.id}>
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

                    <p className="pb-16 font-display text-sm font-semibold tracking-[0.18em] text-muted-foreground">
                        KBU HACKATHON 2026
                    </p>
                </div>
            </div>

            <footer className="sticky bottom-0 z-20 flex items-center justify-between gap-3 bg-primary px-6 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-primary-foreground sm:px-12">
                <span className="font-display text-sm">
                    {reducedMotion ? "Reduced motion" : paused ? "Paused" : "Rolling"}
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
