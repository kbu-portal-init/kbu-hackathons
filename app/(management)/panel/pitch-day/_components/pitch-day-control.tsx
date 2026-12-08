"use client";

import { GripVertical, MonitorPlay, RefreshCw, Shuffle, Users } from "lucide-react";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { getPitchDay, reorderPitchDay } from "@/actions/management/pitch-day";
import { PosterPanel } from "@/components/poster-panel";
import { TeamLogo } from "@/components/team-logo";
import { buttonVariants } from "@/components/ui/button";
import type { PitchSessionDTO, PitchTeamDTO } from "@/lib/contracts/pitch-day";
import { PitchOrderFullscreen } from "./pitch-order-fullscreen";

export function PitchDayControl({ initialSession }: { initialSession: PitchSessionDTO }) {
    const [session, setSession] = useState(initialSession);
    const [draggedId, setDraggedId] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();
    const [status, setStatus] = useState("Ready");
    const saving = useRef(false);

    function save(nextTeams: PitchTeamDTO[]) {
        if (saving.current) return;
        saving.current = true;
        const previous = session;
        setSession((current) => ({ ...current, teams: nextTeams }));
        setStatus("Saving…");
        startTransition(async () => {
            try {
                const result = await reorderPitchDay({
                    sessionId: session.id,
                    teamIds: nextTeams.map((team) => team.id),
                });
                setStatus(result.ok ? "Saved" : result.error.message);
                if (result.ok) {
                    setSession(result.data);
                } else {
                    setSession(previous);
                    const latest = await getPitchDay();
                    if (latest.ok) setSession(latest.data);
                }
            } catch {
                setSession(previous);
                setStatus("Could not save the pitch order. Refresh and try again.");
            } finally {
                saving.current = false;
            }
        });
    }

    function moveTeam(targetId: string) {
        if (saving.current || !draggedId || draggedId === targetId) return;
        const next = [...session.teams];
        const from = next.findIndex((team) => team.id === draggedId);
        const to = next.findIndex((team) => team.id === targetId);
        const [team] = next.splice(from, 1);
        next.splice(to, 0, team);
        save(next.map((item, index) => ({ ...item, position: index })));
        setDraggedId(null);
    }

    return (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,0.8fr)_minmax(420px,1.2fr)]">
            <PosterPanel className="relative overflow-hidden p-6 sm:p-8">
                <div
                    className="absolute -right-20 -top-20 size-56 rounded-full border-[18px] border-primary/20"
                    aria-hidden="true"
                />
                <div className="relative space-y-7">
                    <div className="flex items-center gap-3 text-sm font-semibold text-muted-foreground">
                        <Users className="size-4" /> {session.eligibleCount} approved teams
                    </div>
                    <div>
                        <p className="font-display text-xs font-bold uppercase tracking-[0.25em] text-primary">
                            Pitch Day 2
                        </p>
                        <h2 className="mt-2 max-w-md font-display text-4xl font-bold uppercase leading-none sm:text-6xl">
                            Who pitches next?
                        </h2>
                    </div>
                    <p className="max-w-md text-sm leading-6 text-muted-foreground">
                        Spin once for a fresh order, then drag any team into the exact sequence you want on stage.
                    </p>
                    <div className="flex flex-wrap gap-3">
                        <Link href="/pitch-day/spin" className={buttonVariants({ variant: "outline" })}>
                            <Shuffle /> Open spin stage
                        </Link>
                        <Link href="/pitch-day" className={buttonVariants({ variant: "outline" })}>
                            <MonitorPlay /> Open stage
                        </Link>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                        <RefreshCw className="size-3.5" /> {status}
                    </div>
                    {session.missingSubmissionCount > 0 ? (
                        <p className="border-2 border-destructive/40 bg-destructive/10 p-3 text-sm font-semibold text-destructive">
                            {session.missingSubmissionCount} approved team(s) have no submitted pitch and are excluded.
                        </p>
                    ) : null}
                </div>
            </PosterPanel>
            <PosterPanel className="p-4 sm:p-6">
                <div className="mb-4 flex items-end justify-between gap-4">
                    <div>
                        <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-primary">
                            Live sequence
                        </p>
                        <h2 className="mt-1 font-display text-2xl font-bold uppercase">Team order</h2>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                        <PitchOrderFullscreen teams={session.teams} disabled={isPending} />
                        <span className="text-xs font-semibold text-muted-foreground">Drag to reorder</span>
                    </div>
                </div>
                <ol className="space-y-2" aria-label="Pitch team order">
                    {session.teams.map((team, index) => (
                        <li key={team.id}>
                            <button
                                type="button"
                                disabled={isPending}
                                draggable={!isPending}
                                onDragStart={() => setDraggedId(team.id)}
                                onDragOver={(event) => event.preventDefault()}
                                onDrop={() => moveTeam(team.id)}
                                className="flex w-full items-center gap-3 border-2 border-border bg-background p-3 text-left transition-colors hover:bg-accent/40 focus-visible:bg-accent/40"
                                onKeyDown={(event) => {
                                    if (event.key === "ArrowUp" && index > 0) {
                                        event.preventDefault();
                                        const next = [...session.teams];
                                        [next[index - 1], next[index]] = [next[index], next[index - 1]];
                                        save(next.map((item, itemIndex) => ({ ...item, position: itemIndex })));
                                    }
                                    if (event.key === "ArrowDown" && index < session.teams.length - 1) {
                                        event.preventDefault();
                                        const next = [...session.teams];
                                        [next[index + 1], next[index]] = [next[index], next[index + 1]];
                                        save(next.map((item, itemIndex) => ({ ...item, position: itemIndex })));
                                    }
                                }}
                            >
                                <GripVertical className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                                <span className="w-7 font-display text-xl font-bold text-primary">{index + 1}</span>
                                <TeamLogo imageUrl={team.imageUrl} name={team.displayName} />
                                <span className="min-w-0">
                                    <span className="block truncate font-display font-bold uppercase">
                                        {team.displayName}
                                    </span>
                                    <span className="block truncate text-xs text-muted-foreground">
                                        {team.projectTitle}
                                    </span>
                                </span>
                            </button>
                        </li>
                    ))}
                    {session.teams.length === 0 ? (
                        <p className="border-2 border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                            Spin the order once eligible submissions are ready.
                        </p>
                    ) : null}
                </ol>
            </PosterPanel>
        </div>
    );
}
