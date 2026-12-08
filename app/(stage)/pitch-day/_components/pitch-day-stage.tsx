"use client";

import { ChevronDown, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import { getPitchDay } from "@/actions/management/pitch-day";
import { TeamLogo } from "@/components/team-logo";
import { Button } from "@/components/ui/button";
import type { PitchSessionDTO } from "@/lib/contracts/pitch-day";

export function PitchDayStage({ initialSession }: { initialSession: PitchSessionDTO }) {
    const [session, setSession] = useState(initialSession);
    const [current, setCurrent] = useState(0);
    const [details, setDetails] = useState(false);
    const team = session.teams[current];

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "ArrowRight" || event.key === "PageDown")
                setCurrent((value) => Math.min(value + 1, session.teams.length - 1));
            if (event.key === "ArrowLeft" || event.key === "PageUp") setCurrent((value) => Math.max(value - 1, 0));
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [session.teams.length]);

    async function refresh() {
        const result = await getPitchDay();
        if (result.ok) {
            setSession(result.data);
            setCurrent((value) => Math.min(value, Math.max(result.data.teams.length - 1, 0)));
        }
    }

    if (!team)
        return (
            <main className="flex min-h-screen items-center justify-center bg-background p-8">
                <div className="max-w-xl border-2 border-border bg-card p-10 text-center">
                    <p className="font-display text-5xl font-bold uppercase">No pitch order yet</p>
                    <p className="mt-4 text-muted-foreground">Open the Pitch Day panel and spin an order first.</p>
                    <Button className="mt-6" onClick={refresh}>
                        <RefreshCw /> Refresh
                    </Button>
                </div>
            </main>
        );

    return (
        <main className="min-h-screen bg-background p-5 text-foreground sm:p-8 lg:p-12">
            <div className="mx-auto flex min-h-[calc(100vh-6rem)] max-w-375 flex-col justify-between gap-8 pb-28 sm:pb-32">
                <section className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
                    <div>
                        <div className="flex items-center gap-5">
                            <TeamLogo imageUrl={team.imageUrl} name={team.displayName} size="large" />
                            <div>
                                <p className="font-display text-sm font-bold uppercase tracking-[0.2em] text-primary">
                                    Now pitching
                                </p>
                                <h1 className="mt-2 font-display text-5xl font-bold uppercase leading-[0.9] sm:text-7xl lg:text-8xl">
                                    {team.displayName}
                                </h1>
                            </div>
                        </div>
                        <h2 className="mt-10 max-w-4xl text-2xl font-bold sm:text-4xl">{team.projectTitle}</h2>
                        <div className="mt-8 flex flex-wrap gap-3">
                            {team.members.map((member) => (
                                <div
                                    key={member.id}
                                    className="flex items-center gap-2 border-2 border-border bg-card px-3 py-2"
                                >
                                    {member.imageUrl ? (
                                        <Image
                                            src={member.imageUrl}
                                            alt=""
                                            width={40}
                                            height={40}
                                            unoptimized
                                            className="size-10 object-cover"
                                        />
                                    ) : (
                                        <span className="flex size-10 items-center justify-center bg-accent font-display font-bold">
                                            {member.name.slice(0, 1)}
                                        </span>
                                    )}
                                    <span className="font-semibold">{member.name}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="border-2 border-border bg-card p-6 sm:p-8">
                        <button
                            type="button"
                            className="flex w-full items-center justify-between text-left font-display text-lg font-bold uppercase"
                            onClick={() => setDetails((value) => !value)}
                            aria-expanded={details}
                        >
                            Submission details{" "}
                            <ChevronDown className={`transition-transform ${details ? "rotate-180" : ""}`} />
                        </button>
                        {details ? (
                            <div className="mt-6 space-y-5 text-sm leading-6">
                                <Detail label="Summary" value={team.submission.summary} />
                                <Detail label="Problem" value={team.submission.problem} />
                                <Detail label="Target users" value={team.submission.targetUsers} />
                                <Detail label="Solution" value={team.submission.solution} />
                                <Detail label="Technology" value={team.submission.technologyStack} />
                                <DetailLink label="Repository" value={team.submission.repositoryUrl} />
                                {team.submission.demoUrl ? (
                                    <DetailLink label="Demo" value={team.submission.demoUrl} />
                                ) : null}
                                {team.submission.presentationUrl ? (
                                    <DetailLink label="Presentation" value={team.submission.presentationUrl} />
                                ) : null}
                                {team.submission.demoVideoUrl ? (
                                    <DetailLink label="Demo video" value={team.submission.demoVideoUrl} />
                                ) : null}
                                {team.submission.additionalNotes ? (
                                    <Detail label="Notes" value={team.submission.additionalNotes} />
                                ) : null}
                            </div>
                        ) : (
                            <p className="mt-5 text-sm text-muted-foreground">Expand for the full submission brief.</p>
                        )}
                    </div>
                </section>
                <footer className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-4 border-t-2 border-border bg-background px-5 py-4 sm:px-8 lg:px-12">
                    <Button
                        variant="outline"
                        onClick={() => setCurrent((value) => Math.max(0, value - 1))}
                        disabled={current === 0}
                    >
                        <ChevronLeft /> Previous
                    </Button>
                    <fieldset className="flex gap-1">
                        <legend className="sr-only">Pitch progress</legend>
                        {session.teams.map((item, index) => (
                            <button
                                key={item.id}
                                type="button"
                                aria-label={`Show team ${index + 1}`}
                                onClick={() => setCurrent(index)}
                                className={`h-2 w-8 border border-border ${index === current ? "bg-primary" : "bg-muted"}`}
                            />
                        ))}
                    </fieldset>
                    <Button
                        variant="outline"
                        onClick={() => setCurrent((value) => Math.min(session.teams.length - 1, value + 1))}
                        disabled={current === session.teams.length - 1}
                    >
                        Next <ChevronRight />
                    </Button>
                </footer>
            </div>
        </main>
    );
}

function Detail({ label, value }: { label: string; value: string }) {
    return (
        <div>
            <p className="font-display text-xs font-bold uppercase tracking-[0.15em] text-primary">{label}</p>
            <p className="mt-1">{value}</p>
        </div>
    );
}

function DetailLink({ label, value }: { label: string; value: string }) {
    return (
        <div>
            <p className="font-display text-xs font-bold uppercase tracking-[0.15em] text-primary">{label}</p>
            <a
                className="mt-1 block break-all font-semibold text-foreground underline underline-offset-4 hover:text-primary"
                href={value}
                target="_blank"
                rel="noreferrer"
            >
                {value}
            </a>
        </div>
    );
}
