"use client";

import { ArrowLeft, MonitorPlay, RotateCw, Shuffle } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { spinPitchDay } from "@/actions/management/pitch-day";
import { TeamLogo } from "@/components/team-logo";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import type { PitchSessionDTO, PitchTeamDTO } from "@/lib/contracts/pitch-day";

type SpinPhase = "ready" | "spinning" | "revealed" | "error";

const SPIN_DURATION = 6800;

export function PitchDaySpinStage({
    initialSession,
    initialEligibleTeams,
}: {
    initialSession: PitchSessionDTO;
    initialEligibleTeams: PitchTeamDTO[];
}) {
    const [session, setSession] = useState(initialSession);
    const [drawTeams, setDrawTeams] = useState(initialEligibleTeams);
    const [phase, setPhase] = useState<SpinPhase>("ready");
    const [reelIndex, setReelIndex] = useState(0);
    const [error, setError] = useState<string | null>(null);
    const [reducedMotion, setReducedMotion] = useState(false);
    const [confirmOpen, setConfirmOpen] = useState(false);

    function requestSpin() {
        if (phase !== "spinning" && drawTeams.length > 0) setConfirmOpen(true);
    }

    useEffect(() => {
        const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
        const updatePreference = () => setReducedMotion(mediaQuery.matches);
        updatePreference();
        mediaQuery.addEventListener("change", updatePreference);
        return () => mediaQuery.removeEventListener("change", updatePreference);
    }, []);

    useEffect(() => {
        if (phase !== "spinning" || reducedMotion || drawTeams.length < 2) return;

        const interval = window.setInterval(() => {
            setReelIndex((current) => Math.min(current + 1, drawTeams.length * 3 - 1));
        }, 110);

        return () => window.clearInterval(interval);
    }, [phase, reducedMotion, drawTeams.length]);

    async function startSpin() {
        if (phase === "spinning" || drawTeams.length === 0) return;

        setConfirmOpen(false);
        setError(null);
        setPhase("spinning");
        setReelIndex(0);

        const startedAt = Date.now();
        let result: Awaited<ReturnType<typeof spinPitchDay>>;
        try {
            result = await spinPitchDay();
        } catch {
            setError("The spin request failed. Please try again.");
            setPhase("error");
            return;
        }
        const minimumDuration = reducedMotion || drawTeams.length < 2 ? 800 : SPIN_DURATION;
        const remaining = Math.max(0, minimumDuration - (Date.now() - startedAt));

        if (remaining > 0) await new Promise((resolve) => window.setTimeout(resolve, remaining));

        if (!result.ok) {
            setError(result.error.message);
            setPhase("error");
            return;
        }

        setSession(result.data);
        setDrawTeams(result.data.teams);
        setReelIndex(0);
        setPhase("revealed");
    }

    const teamCount = phase === "revealed" ? session.teams.length : drawTeams.length;

    return (
        <main className="min-h-dvh overflow-x-hidden bg-background px-4 py-6 text-foreground sm:px-8 sm:py-8">
            <div className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-7xl flex-col sm:min-h-[calc(100dvh-4rem)]">
                <header className="flex items-start justify-between gap-6">
                    <div>
                        <p className="font-display text-xs font-bold uppercase tracking-[0.28em] text-primary">
                            Pitch Day 2 · Live draw
                        </p>
                        <h1 className="mt-3 max-w-3xl font-display text-4xl font-bold uppercase leading-[0.9] sm:text-7xl">
                            {phase === "spinning" ? "Drawing the order" : "Who pitches first?"}
                        </h1>
                    </div>
                    <p className="shrink-0 pt-1 text-right text-sm font-semibold text-muted-foreground">
                        {teamCount} teams
                        <span className="block text-xs font-normal">
                            {phase === "revealed" ? "saved pitch order" : "eligible for the draw"}
                        </span>
                    </p>
                </header>

                <div className="flex flex-1 flex-col justify-center py-8 sm:py-10">
                    {phase === "ready" ? <ReadyView teams={drawTeams} onStart={requestSpin} /> : null}
                    {phase === "spinning" ? (
                        <SpinView teams={drawTeams} reelIndex={reelIndex} reducedMotion={reducedMotion} />
                    ) : null}
                    {phase === "revealed" ? <RevealView session={session} onSpinAgain={requestSpin} /> : null}
                    {phase === "error" ? <ErrorView message={error} onRetry={requestSpin} /> : null}
                </div>

                <footer className="flex flex-wrap items-center justify-between gap-3 pt-4 text-sm font-semibold">
                    <Link href="/panel/pitch-day" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                        <ArrowLeft /> Back to controls
                    </Link>
                    {phase === "revealed" ? (
                        <Link href="/pitch-day" className={buttonVariants({ variant: "outline", size: "sm" })}>
                            <MonitorPlay /> Open pitch stage
                        </Link>
                    ) : null}
                </footer>
            </div>
            <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Spin a new pitch order?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will immediately save a new random order for all eligible teams, replacing the current
                            order and any manual adjustments.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => void startSpin()} disabled={phase === "spinning"}>
                            Confirm spin
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </main>
    );
}

function ReadyView({ teams, onStart }: { teams: PitchTeamDTO[]; onStart: () => void }) {
    if (teams.length === 0) {
        return (
            <section className="mx-auto w-full max-w-2xl text-center">
                <p className="font-display text-2xl font-bold uppercase sm:text-4xl">No teams are ready</p>
                <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-muted-foreground">
                    Approved teams with final submissions will appear here when the order can be drawn.
                </p>
            </section>
        );
    }

    return (
        <section aria-labelledby="ready-title" className="space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <p className="text-sm font-semibold text-muted-foreground">All eligible teams are in the draw.</p>
                    <h2 id="ready-title" className="mt-1 font-display text-2xl font-bold uppercase sm:text-4xl">
                        Every team gets a place on stage
                    </h2>
                </div>
                <Button onClick={onStart} size="lg">
                    <Shuffle /> Start live spin
                </Button>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {teams.map((team) => (
                    <TeamTile key={team.id} team={team} />
                ))}
            </div>
        </section>
    );
}

function SpinView({
    teams,
    reelIndex,
    reducedMotion,
}: {
    teams: PitchTeamDTO[];
    reelIndex: number;
    reducedMotion: boolean;
}) {
    const reelTeams = Array.from({ length: 7 }, (_, copyIndex) =>
        teams.map((team, teamIndex) => ({
            copyIndex,
            position: copyIndex * teams.length + teamIndex,
            team,
        })),
    ).flat();
    const activeIndex = teams.length * 3 + reelIndex;

    return (
        <section className="mx-auto w-full max-w-4xl text-center" aria-live="polite">
            <p className="text-sm font-semibold text-muted-foreground">
                {reducedMotion ? "Preparing the saved order" : "All teams are cycling through the draw"}
            </p>
            <div className="relative mt-6 h-112 overflow-hidden">
                <div
                    className={`absolute left-0 top-1/2 w-full ${reducedMotion ? "" : "transition-transform duration-100 ease-out"}`}
                    style={{ transform: `translateY(-${activeIndex * 4 + 2}rem)` }}
                >
                    {reelTeams.map(({ copyIndex, position, team }) => {
                        const isCenter = position === activeIndex;
                        const distance = Math.abs(position - activeIndex);
                        const fadedClass = distance === 1 ? "opacity-70" : "opacity-40";

                        return (
                            <div
                                key={`${team.id}-${copyIndex}`}
                                className={`flex h-16 items-center justify-center gap-3 px-4 ${
                                    isCenter
                                        ? "scale-[1.03] bg-primary text-primary-foreground"
                                        : `bg-card/60 text-foreground ${fadedClass}`
                                }`}
                            >
                                <TeamLogo imageUrl={team.imageUrl} name={team.displayName} />
                                <span className="min-w-0 truncate font-display text-lg font-bold uppercase sm:text-2xl">
                                    {team.displayName}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>
            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                {reducedMotion ? "Reduced motion" : "The reel is slowing down"}
            </p>
        </section>
    );
}

function RevealView({ session, onSpinAgain }: { session: PitchSessionDTO; onSpinAgain: () => void }) {
    const firstTeam = session.teams[0];

    if (!firstTeam) return <ErrorView message="The saved order is empty." onRetry={onSpinAgain} />;

    return (
        <section className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center">
            <div className="bg-primary p-6 text-primary-foreground sm:p-10">
                <p className="font-display text-sm font-bold uppercase tracking-[0.2em]">First to pitch</p>
                <div className="mt-8 flex items-center gap-5">
                    <TeamLogo imageUrl={firstTeam.imageUrl} name={firstTeam.displayName} size="large" />
                    <div className="min-w-0">
                        <h2 className="wrap-break-word font-display text-4xl font-bold uppercase leading-[0.9] sm:text-6xl">
                            {firstTeam.displayName}
                        </h2>
                        <p className="mt-3 wrap-break-word text-sm font-semibold text-primary-foreground/80 sm:text-base">
                            {firstTeam.projectTitle}
                        </p>
                    </div>
                </div>
                <Button
                    onClick={onSpinAgain}
                    variant="outline"
                    className="mt-10 bg-transparent text-primary-foreground"
                >
                    <RotateCw /> Spin again
                </Button>
            </div>
            <div>
                <p className="font-display text-sm font-bold uppercase tracking-[0.2em] text-primary">Pitch order</p>
                <ol className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
                    {session.teams.map((team, index) => (
                        <li key={team.id} className="flex min-w-0 items-center gap-2 py-1">
                            <span className="w-6 shrink-0 font-display text-xl font-bold text-primary">
                                {index + 1}
                            </span>
                            <span className="min-w-0 truncate text-sm font-semibold uppercase">{team.displayName}</span>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
}

function ErrorView({ message, onRetry }: { message: string | null; onRetry: () => void }) {
    return (
        <section className="mx-auto w-full max-w-xl text-center">
            <p className="font-display text-3xl font-bold uppercase">The draw could not finish</p>
            <p className="mt-3 text-sm text-muted-foreground">{message ?? "Please try again."}</p>
            <Button onClick={onRetry} className="mt-6">
                <RotateCw /> Try again
            </Button>
        </section>
    );
}

function TeamTile({ team }: { team: PitchTeamDTO }) {
    return (
        <div className="flex min-w-0 items-center gap-3 bg-card px-3 py-3">
            <TeamLogo imageUrl={team.imageUrl} name={team.displayName} />
            <span className="min-w-0 truncate text-left text-sm font-semibold uppercase">{team.displayName}</span>
        </div>
    );
}
