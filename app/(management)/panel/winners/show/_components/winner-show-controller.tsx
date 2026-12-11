"use client";

import { ExternalLink, Megaphone, Radio, RotateCcw, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
    finishWinnerShow,
    getWinnerShow,
    openWinnerShow,
    resetWinnerShow,
    revealWinnerShow,
} from "@/actions/management/winner-show";
import { Button } from "@/components/ui/button";
import type { WinnerDTO, WinnerPlacement, WinnerShowDTO, WinnerShowEvent } from "@/lib/contracts/winners";
import { useWinnerShowRealtime } from "@/lib/realtime/winner-show-client";
import { isStageFooterShortcut } from "@/lib/utils/kickoff-footer-shortcut";

const placements: Array<{ value: WinnerPlacement; label: string; emoji: string; slug: string }> = [
    { value: "FIRST_RUNNER_UP", label: "1st runner-up", emoji: "🥈", slug: "first-runner-up" },
    { value: "WINNER", label: "Winner", emoji: "🏆", slug: "winner" },
    { value: "SECOND_RUNNER_UP", label: "2nd runner-up", emoji: "🥉", slug: "second-runner-up" },
];

const phaseLabel = {
    IDLE: "Ready",
    OPEN: "Waiting",
    REVEAL: "Revealed",
    FINISHED: "Finished",
} as const;

export function WinnerShowController({ initialShow, winners }: { initialShow: WinnerShowDTO; winners: WinnerDTO[] }) {
    const router = useRouter();
    const [show, setShow] = useState(initialShow);
    const showRef = useRef(initialShow);
    const [pending, setPending] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [footerVisible, setFooterVisible] = useState(false);
    const winnerByPlacement = new Map(winners.map((winner) => [winner.placement, winner]));
    const applyShow = useCallback((next: WinnerShowDTO | WinnerShowEvent) => {
        const normalized: WinnerShowDTO = "id" in next ? next : { ...showRef.current, ...next };
        if (normalized.revision <= showRef.current.revision) return false;

        showRef.current = normalized;
        setShow(normalized);
        return true;
    }, []);

    const { status } = useWinnerShowRealtime({
        channels: ["winner-show-2026"],
        events: ["winner-show.changed", "winner.changed"],
        onData: ({ event, data }) => {
            if (event === "winner-show.changed") {
                applyShow(data);
                return;
            } else router.refresh();
        },
    });

    useEffect(() => {
        const timer = window.setInterval(() => {
            void (async () => {
                try {
                    const result = await getWinnerShow();
                    if (result.ok) {
                        applyShow(result.data);
                        router.refresh();
                    }
                } catch {
                    // Realtime remains the primary transport; the next interval retries the database read.
                }
            })();
        }, 5_000);
        return () => window.clearInterval(timer);
    }, [applyShow, router]);

    useEffect(() => {
        applyShow(initialShow);
    }, [applyShow, initialShow]);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (!isStageFooterShortcut(event)) return;
            event.preventDefault();
            setFooterVisible((visible) => !visible);
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);

    async function run(
        key: string,
        action: () => Promise<{ ok: boolean; data?: WinnerShowDTO; error?: { message: string } }>,
    ) {
        setPending(key);
        setError(null);
        try {
            const result = await action();
            if (result.ok && result.data) applyShow(result.data);
            if (!result.ok) setError(result.error?.message ?? "Could not update the reveal.");
        } catch {
            setError("Could not update the reveal.");
        } finally {
            setPending(null);
        }
    }

    return (
        <div aria-keyshortcuts="F8" className="space-y-6">
            <section className="flex flex-col gap-4 border-2 border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div className="flex items-center gap-3">
                    <span
                        className={`flex size-10 items-center justify-center ${status === "connected" ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"}`}
                    >
                        <Radio className="size-5" />
                    </span>
                    <div>
                        <p className="font-display text-xs font-bold uppercase tracking-widest text-muted-foreground">
                            Stage connection
                        </p>
                        <p className="mt-1 font-semibold">
                            {status === "connected" ? "Live stage connected" : "Using refresh fallback"}
                        </p>
                    </div>
                </div>
            </section>

            {error ? (
                <p className="border-2 border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">{error}</p>
            ) : null}

            <div className="grid gap-5 lg:grid-cols-3">
                {placements.map((placement) => {
                    const winner = winnerByPlacement.get(placement.value);
                    const active =
                        show.activePlacement === placement.value && show.phase !== "IDLE" && show.phase !== "FINISHED";
                    const isStageReady = winner?.status === "PUBLISHED" && winner.stageReadyAt !== null;
                    return (
                        <article
                            key={placement.value}
                            className={`border-2 p-5 transition-colors ${active ? "border-primary bg-primary/10" : "border-border bg-card"}`}
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-3xl" aria-hidden="true">
                                        {placement.emoji}
                                    </p>
                                    <h2 className="mt-4 font-display text-2xl font-bold uppercase">
                                        {placement.label}
                                    </h2>
                                </div>
                                <span
                                    className={`border px-2 py-1 font-display text-[10px] font-bold uppercase tracking-widest ${active ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`}
                                >
                                    {active ? phaseLabel[show.phase] : isStageReady ? "Stage ready" : "Not ready"}
                                </span>
                            </div>

                            <div className="mt-6 min-h-18 border-l-2 border-primary pl-3">
                                <p className="font-semibold">{winner?.teamName ?? "No winner record"}</p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {winner?.projectName ?? "Create and prepare this placement for the stage first."}
                                </p>
                            </div>

                            <div className="mt-6 grid gap-2">
                                <Button
                                    disabled={!isStageReady || pending !== null}
                                    onClick={() =>
                                        void run(`${placement.value}-open`, () =>
                                            openWinnerShow({ placement: placement.value }),
                                        )
                                    }
                                >
                                    <Megaphone /> Open waiting screen
                                </Button>
                                <Button
                                    variant="accent"
                                    disabled={!isStageReady || pending !== null}
                                    onClick={() =>
                                        void run(`${placement.value}-reveal`, () =>
                                            revealWinnerShow({ placement: placement.value }),
                                        )
                                    }
                                >
                                    <Sparkles /> Reveal winner
                                </Button>
                                <Link
                                    href={`/winner-stage/${placement.slug}`}
                                    target="_blank"
                                    className="mt-1 inline-flex min-h-10 items-center justify-center gap-2 border-2 border-border px-3 font-display text-xs font-semibold uppercase tracking-wide hover:bg-muted"
                                >
                                    <ExternalLink className="size-4" /> Open stage page
                                </Link>
                            </div>
                        </article>
                    );
                })}
            </div>

            <footer
                hidden={!footerVisible}
                className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-border bg-card/95 p-4 shadow-[0_-4px_0_#000] backdrop-blur sm:p-5"
            >
                <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">Stage actions</p>
                    <div className="flex flex-wrap gap-2">
                        <Button
                            variant="outline"
                            disabled={pending !== null}
                            onClick={() => void run("reset", () => resetWinnerShow())}
                        >
                            <RotateCcw /> Reset
                        </Button>
                        <Button
                            variant="outline"
                            disabled={pending !== null}
                            onClick={() => void run("finish", () => finishWinnerShow())}
                        >
                            Finish show
                        </Button>
                    </div>
                </div>
            </footer>
        </div>
    );
}
