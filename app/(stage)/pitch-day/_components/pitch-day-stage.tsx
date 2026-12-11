"use client";

import { ChevronDown, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import { getPitchDay } from "@/actions/management/pitch-day";
import { TeamLogo } from "@/components/team-logo";
import { Button } from "@/components/ui/button";
import type { PitchSessionDTO } from "@/lib/contracts/pitch-day";
import { isStageFooterShortcut } from "@/lib/utils/kickoff-footer-shortcut";

export function PitchDayStage({ initialSession }: { initialSession: PitchSessionDTO }) {
    const [session, setSession] = useState(initialSession);
    const [current, setCurrent] = useState(0);
    const [details, setDetails] = useState(true);
    const [footerVisible, setFooterVisible] = useState(false);
    const team = session.teams[current];

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (session.teams.length === 0 || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey)
                return;
            const target = event.target;
            if (
                target instanceof HTMLElement &&
                (target.isContentEditable || target.closest("input, textarea, select"))
            )
                return;
            if (event.key === "ArrowRight" || event.key === "PageDown")
                setCurrent((value) => Math.min(value + 1, session.teams.length - 1));
            if (event.key === "ArrowLeft" || event.key === "PageUp") setCurrent((value) => Math.max(value - 1, 0));
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [session.teams.length]);

    useEffect(() => {
        const onFooterShortcut = (event: KeyboardEvent) => {
            if (!isStageFooterShortcut(event)) return;
            event.preventDefault();
            setFooterVisible((value) => !value);
        };
        window.addEventListener("keydown", onFooterShortcut);
        return () => window.removeEventListener("keydown", onFooterShortcut);
    }, []);

    async function refresh() {
        const result = await getPitchDay();
        if (result.ok) {
            setSession(result.data);
            setCurrent((value) => Math.max(0, Math.min(value, result.data.teams.length - 1)));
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
        <main
            aria-keyshortcuts="F8"
            className="min-h-dvh overflow-x-hidden bg-background p-5 text-foreground sm:p-8 lg:p-12"
        >
            <div className="mx-auto flex min-h-[calc(100dvh-6rem)] max-w-375 flex-col gap-6 pb-28 sm:gap-8 sm:pb-32">
                <section className="grid gap-6 lg:grid-cols-[minmax(17rem,0.32fr)_minmax(0,0.68fr)] lg:gap-10">
                    <aside className="border-b-2 border-border pb-6 lg:border-r-2 lg:border-b-0 lg:pr-8">
                        <div className="flex items-center gap-5 sm:gap-7">
                            <TeamLogo imageUrl={team.imageUrl} name={team.displayName} size="large" />
                            <h2 className="min-w-0 wrap-break-word font-display text-3xl font-bold uppercase leading-tight">
                                {team.displayName}
                            </h2>
                        </div>

                        <h3 className="mt-8 font-display text-sm font-bold uppercase tracking-[0.18em] text-primary">
                            Meet the team
                        </h3>
                        {team.members.length > 0 ? (
                            <div className="mt-4 grid grid-cols-1 gap-3">
                                {team.members.map((member) => (
                                    <div
                                        key={member.id}
                                        className="flex min-w-0 items-center gap-3 border border-border bg-card p-3"
                                    >
                                        {member.imageUrl ? (
                                            <Image
                                                src={member.imageUrl}
                                                alt={`${member.name} profile image`}
                                                width={40}
                                                height={40}
                                                unoptimized
                                                className="size-10 shrink-0 object-cover"
                                            />
                                        ) : (
                                            <span className="flex size-10 shrink-0 items-center justify-center bg-accent font-display font-bold text-accent-foreground">
                                                {member.name.trim().slice(0, 1).toUpperCase() || "?"}
                                            </span>
                                        )}
                                        <span className="min-w-0 wrap-break-word font-semibold">{member.name}</span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="mt-4 text-sm text-muted-foreground">No members listed.</p>
                        )}
                    </aside>

                    <section className="flex min-w-0 flex-col">
                        <header className="pb-6">
                            <p className="font-display text-sm font-bold uppercase tracking-[0.2em] text-primary">
                                Now pitching
                            </p>
                            <h1 className="mt-2 wrap-break-word font-display text-5xl font-bold uppercase leading-[0.9] sm:text-6xl">
                                {team.projectTitle}
                            </h1>
                        </header>

                        <div className="mt-6 border-2 border-border bg-card p-6 sm:p-8">
                            <button
                                type="button"
                                className="flex w-full shrink-0 items-center justify-between text-left font-display text-lg font-bold uppercase"
                                onClick={() => setDetails((value) => !value)}
                                aria-expanded={details}
                                aria-controls="pitch-submission-details"
                            >
                                Details{" "}
                                <ChevronDown className={`transition-transform ${details ? "rotate-180" : ""}`} />
                            </button>
                            <div id="pitch-submission-details" key={team.id}>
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
                                    <p className="mt-5 text-sm text-muted-foreground">
                                        Expand for the full submission brief.
                                    </p>
                                )}
                            </div>
                        </div>
                    </section>
                </section>
                <footer
                    hidden={!footerVisible}
                    className="fixed inset-x-0 bottom-0 z-20 flex flex-wrap items-center justify-between gap-3 border-t-2 border-border bg-background px-5 py-4 sm:px-8 lg:px-12"
                >
                    <Button
                        variant="outline"
                        onClick={() => setCurrent((value) => Math.max(0, value - 1))}
                        disabled={current === 0}
                    >
                        <ChevronLeft /> Previous
                    </Button>
                    <fieldset className="order-last flex w-full flex-wrap justify-center gap-1 lg:order-none lg:w-auto lg:min-w-0 lg:flex-1">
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
