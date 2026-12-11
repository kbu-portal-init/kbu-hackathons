import { ArrowUpRight, BookOpen, ClipboardCheck, FileText, Presentation, Trophy } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { PosterPanel } from "@/components/poster-panel";
import { buttonVariants } from "@/components/ui/button";
import type { Messages } from "@/lib/i18n/messages";

export function ReferenceSections({ t }: { t: Messages["references"] }) {
    return (
        <section aria-labelledby="guide-title" className="scroll-mt-24" id="guide">
            <header className="max-w-2xl">
                <h2 className="font-display text-2xl font-bold tracking-tight text-foreground" id="guide-title">
                    {t.guide.title}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">{t.guide.description}</p>
            </header>

            <PosterPanel className="mt-5 divide-y-2 divide-border/15">
                <article className="p-6">
                    <div className="flex items-center gap-3">
                        <span className="flex size-10 items-center justify-center bg-accent text-accent-foreground">
                            <BookOpen className="size-5" />
                        </span>
                        <h3 className="font-display text-xl font-bold tracking-tight text-foreground">
                            {t.guide.challenge.title}
                        </h3>
                    </div>
                    <p className="mt-4 text-sm font-medium text-foreground">{t.guide.challenge.lead}</p>
                    <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{t.guide.challenge.body}</p>
                    <Link
                        className={buttonVariants({ variant: "outline", size: "sm", className: "mt-4" })}
                        href="/kickoff"
                    >
                        {t.guide.challenge.kickoffLink}
                        <ArrowUpRight aria-hidden="true" className="size-4" />
                    </Link>
                    <p className="mt-5 font-display text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                        {t.guide.challenge.outcomeLabel}
                    </p>
                    <ul className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                        {t.guide.challenge.outcomes.map((outcome) => (
                            <li className="flex gap-2 text-foreground" key={outcome}>
                                <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 bg-primary" />
                                <span>{outcome}</span>
                            </li>
                        ))}
                    </ul>
                </article>

                <article className="p-6">
                    <div className="flex items-center gap-3">
                        <span className="flex size-10 items-center justify-center bg-accent text-accent-foreground">
                            <ClipboardCheck className="size-5" />
                        </span>
                        <h3 className="font-display text-xl font-bold tracking-tight text-foreground">
                            {t.guide.rules.title}
                        </h3>
                    </div>
                    <p className="mt-4 text-sm font-medium text-foreground">{t.guide.rules.lead}</p>
                    <dl className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2">
                        {t.guide.rules.items.map(([label, text]) => (
                            <div className="border-l-2 border-primary/40 pl-3" key={label}>
                                <dt className="font-display text-sm font-semibold text-foreground">{label}</dt>
                                <dd className="mt-1 text-sm leading-6 text-muted-foreground">{text}</dd>
                            </div>
                        ))}
                    </dl>
                </article>

                <article className="p-6">
                    <div className="flex items-center gap-3">
                        <span className="flex size-10 items-center justify-center bg-accent text-accent-foreground">
                            <Trophy className="size-5" />
                        </span>
                        <h3 className="font-display text-xl font-bold tracking-tight text-foreground">
                            {t.guide.judging.title}
                        </h3>
                    </div>
                    <p className="mt-4 max-w-3xl text-sm font-medium text-foreground">{t.guide.judging.lead}</p>
                    <ol className="mt-4 grid gap-3 sm:grid-cols-2">
                        {t.guide.judging.items.map((item, index) => (
                            <li className="flex items-baseline gap-3 text-sm text-foreground" key={item}>
                                <span className="font-display text-xs font-bold text-primary">
                                    {String(index + 1).padStart(2, "0")}
                                </span>
                                <span>{item}</span>
                            </li>
                        ))}
                    </ol>
                </article>

                <article className="p-6">
                    <div className="flex items-center gap-3">
                        <span className="flex size-10 items-center justify-center bg-accent text-accent-foreground">
                            <Presentation className="size-5" />
                        </span>
                        <h3 className="font-display text-xl font-bold tracking-tight text-foreground">
                            {t.guide.pitch.title}
                        </h3>
                    </div>
                    <p className="mt-4 max-w-3xl text-sm font-medium text-foreground">{t.guide.pitch.lead}</p>
                    <p className="mt-4 max-w-3xl border-l-4 border-primary pl-4 font-semibold text-foreground">
                        {t.guide.pitch.laptopRule}
                    </p>
                    <figure className="mt-5">
                        <Image
                            src="/images/how-to-pitch.png"
                            alt={t.guide.pitch.screenAlt}
                            width={1720}
                            height={948}
                            sizes="(max-width: 768px) 100vw, 75vw"
                            className="h-auto w-full border border-border"
                        />
                        <figcaption className="mt-2 text-sm leading-6 text-muted-foreground">
                            {t.guide.pitch.screenCaption}
                        </figcaption>
                    </figure>
                    <h4 className="mt-5 font-semibold text-foreground">{t.guide.pitch.flowTitle}</h4>
                    <ol className="mt-2 flex list-decimal flex-col gap-2 pl-5 text-sm leading-6 text-foreground">
                        {t.guide.pitch.flow.map((step) => (
                            <li key={step}>{step}</li>
                        ))}
                    </ol>
                    <p className="mt-4 max-w-3xl text-sm leading-6 text-foreground">{t.guide.pitch.timingNote}</p>
                    <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">
                        {t.guide.pitch.recommendation}
                    </p>
                    <div className="mt-4 sm:grid sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-4">
                        <p className="text-xs font-semibold text-muted-foreground">{t.guide.pitch.timeLabel}</p>
                    </div>
                    <ol className="mt-2 grid gap-3">
                        {t.guide.pitch.sections.map((item) => (
                            <li className="grid gap-1 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-4" key={item.time}>
                                <span className="font-display text-sm font-bold text-primary">{item.time}</span>
                                <div>
                                    <h4 className="font-semibold text-foreground">{item.title}</h4>
                                    <p className="mt-1 text-sm leading-6 text-muted-foreground">{item.description}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                    <h4 className="mt-5 font-semibold text-foreground">{t.guide.pitch.preparationTitle}</h4>
                    <ul className="mt-2 flex list-disc flex-col gap-2 pl-5 text-sm leading-6 text-foreground">
                        {t.guide.pitch.preparation.map((tip) => (
                            <li key={tip}>{tip}</li>
                        ))}
                    </ul>
                    <section className="mt-5 border-t-2 border-border/15 pt-5">
                        <div className="grid gap-1 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-4">
                            <span className="font-display text-sm font-bold text-primary">
                                {t.guide.pitch.qAndA.time}
                            </span>
                            <div>
                                <h4 className="font-semibold text-foreground">{t.guide.pitch.qAndA.title}</h4>
                                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                                    {t.guide.pitch.qAndA.lead}
                                </p>
                            </div>
                        </div>
                        <ul className="mt-3 grid gap-2 sm:ml-32">
                            {t.guide.pitch.qAndA.tips.map((tip) => (
                                <li className="flex gap-2 text-sm text-foreground" key={tip}>
                                    <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 bg-primary" />
                                    <span>{tip}</span>
                                </li>
                            ))}
                        </ul>
                        <p className="mt-3 text-sm leading-6 text-muted-foreground sm:ml-32">
                            {t.guide.pitch.qAndA.answerAdvice}
                        </p>
                    </section>
                </article>

                <article className="p-6">
                    <div className="flex items-center gap-3">
                        <span className="flex size-10 items-center justify-center bg-accent text-accent-foreground">
                            <FileText className="size-5" />
                        </span>
                        <h3 className="font-display text-xl font-bold tracking-tight text-foreground">
                            {t.guide.submission.title}
                        </h3>
                    </div>
                    <p className="mt-4 text-sm font-medium text-foreground">{t.guide.submission.lead}</p>
                    <p className="mt-5 font-display text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                        {t.guide.submission.checklistLabel}
                    </p>
                    <ul className="mt-2 space-y-2 text-sm">
                        {t.guide.submission.checklist.map((item) => (
                            <li className="flex gap-2 text-foreground" key={item}>
                                <span
                                    aria-hidden="true"
                                    className="mt-1 flex size-4 shrink-0 items-center justify-center border-2 border-border"
                                >
                                    <span className="size-1.5 bg-primary" />
                                </span>
                                <span>{item}</span>
                            </li>
                        ))}
                    </ul>
                    <p className="mt-4 text-sm leading-6 text-muted-foreground">{t.guide.submission.finalizeNote}</p>
                    <p className="mt-2 text-sm font-medium leading-6 text-foreground">
                        {t.guide.submission.deckDeadlineNote}
                    </p>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{t.guide.submission.repositoryNote}</p>
                    <Link className={buttonVariants({ variant: "brand", className: "mt-5" })} href="/team/submit">
                        {t.guide.submission.cta}
                        <ArrowUpRight className="size-4" />
                    </Link>
                </article>
            </PosterPanel>
        </section>
    );
}
