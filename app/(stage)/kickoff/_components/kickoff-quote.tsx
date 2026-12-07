"use client";

import { useEffect, useState } from "react";

const quotes = [
    "Ship something that works.",
    "Demo early. Demo often.",
    "Drink water.",
    "Keep going.",
    "Make it real.",
    "Small steps still ship.",
    "Strentech.",
] as const;

const QUOTE_INTERVAL_MS = 5_000;
const QUOTE_FADE_MS = 350;

export function KickoffQuote() {
    const [quoteIndex, setQuoteIndex] = useState(0);
    const [fading, setFading] = useState(false);

    useEffect(() => {
        let fadeTimeout: number | undefined;
        const interval = window.setInterval(() => {
            if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                setQuoteIndex((current) => (current + 1) % quotes.length);
                return;
            }
            setFading(true);
            fadeTimeout = window.setTimeout(() => {
                setQuoteIndex((current) => (current + 1) % quotes.length);
                setFading(false);
            }, QUOTE_FADE_MS);
        }, QUOTE_INTERVAL_MS);

        return () => {
            window.clearInterval(interval);
            if (fadeTimeout !== undefined) window.clearTimeout(fadeTimeout);
        };
    }, []);

    return (
        <p aria-hidden="true" className={`kickoff-quote text-muted-foreground${fading ? " is-fading" : ""}`}>
            {quotes[quoteIndex]}
        </p>
    );
}
