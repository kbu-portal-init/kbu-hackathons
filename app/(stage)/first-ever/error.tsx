"use client";

export default function FirstEverError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
    return (
        <main className="flex min-h-dvh items-center justify-center bg-foreground px-6 py-12 text-center text-background">
            <div className="max-w-2xl">
                <span aria-hidden="true" className="mx-auto mb-8 block size-4 bg-primary" />
                <p className="font-display text-sm font-semibold text-primary">KBU Hackathon 2026</p>
                <h1 className="mt-4 font-display text-[clamp(3rem,10vw,7rem)] font-bold leading-[0.85] tracking-[-0.06em]">
                    Event display unavailable
                </h1>
                <p className="mx-auto mt-8 max-w-md text-base leading-7 text-background/70">
                    The event display could not load. Try the display again when you are ready.
                </p>
                <button
                    type="button"
                    onClick={reset}
                    className="mt-8 min-h-11 border-2 border-primary bg-primary px-5 py-3 font-display text-sm font-bold text-primary-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                >
                    Reload event display
                </button>
            </div>
        </main>
    );
}
