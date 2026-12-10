"use client";
import { Pause, Play } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { JudgeDTO } from "@/lib/contracts/judges";

function isInteractiveTarget(target: EventTarget | null) {
    if (!(target instanceof HTMLElement)) return false;
    return target.isContentEditable || ["BUTTON", "INPUT", "TEXTAREA", "SELECT", "A"].includes(target.tagName);
}

export function JudgePresentation({ judges }: { judges: JudgeDTO[] }) {
    const [index, setIndex] = useState(0);
    const [paused, setPaused] = useState(false);
    useEffect(() => {
        if (paused || judges.length < 2) return;
        const timer = window.setInterval(() => setIndex((value) => (value + 1) % judges.length), 8000);
        return () => window.clearInterval(timer);
    }, [paused, judges.length]);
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
            if (event.key === "ArrowRight") setIndex((value) => (value + 1) % judges.length);
            if (event.key === "ArrowLeft") setIndex((value) => (value - 1 + judges.length) % judges.length);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [judges.length]);
    if (!judges.length)
        return (
            <main className="flex min-h-screen items-center justify-center p-8">
                <p>No judges have been added yet.</p>
            </main>
        );
    const judge = judges[index];
    return (
        <main className="flex min-h-screen flex-col justify-center bg-background p-8 text-foreground sm:p-16">
            <div className="mx-auto w-full max-w-5xl">
                <div className="mb-10 flex justify-between font-display text-sm uppercase tracking-[0.2em] text-primary">
                    <span>Meet the judges</span>
                    <span>
                        {String(index + 1).padStart(2, "0")} / {String(judges.length).padStart(2, "0")}
                    </span>
                </div>
                <div key={judge.id} className="grid gap-10 md:grid-cols-[minmax(16rem,32%)_1fr] md:items-center">
                    <div className="aspect-square overflow-hidden border-2 border-border bg-accent">
                        {judge.imageUrl ? (
                            <Image
                                src={judge.imageUrl}
                                alt={judge.name}
                                width={800}
                                height={800}
                                unoptimized
                                className="size-full object-cover"
                            />
                        ) : (
                            <div className="flex size-full items-center justify-center font-display text-[10rem] text-accent-foreground">
                                {judge.name.charAt(0)}
                            </div>
                        )}
                    </div>
                    <div>
                        <h1 className="font-display text-6xl font-bold tracking-tight sm:text-8xl">{judge.name}</h1>
                        <p className="mt-5 text-2xl text-primary sm:text-3xl">{judge.position}</p>
                        <p className="mt-2 text-xl text-muted-foreground">{judge.organization}</p>
                    </div>
                </div>
                <div className="mt-12 flex justify-between">
                    <Button variant="outline" onClick={() => setPaused((value) => !value)}>
                        {paused ? <Play /> : <Pause />}
                        {paused ? "Resume" : "Pause"}
                    </Button>
                    <Button variant="outline" onClick={() => setIndex((value) => (value + 1) % judges.length)}>
                        Next judge
                    </Button>
                </div>
            </div>
        </main>
    );
}
