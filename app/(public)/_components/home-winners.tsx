import { Trophy } from "lucide-react";
import Image from "next/image";
import type { PublicWinnerDTO, WinnerPlacement } from "@/lib/contracts/winners";
import { listPublicWinners } from "@/lib/data/winners";
import type { Locale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";
import { isOwnedR2PublicUrl } from "@/lib/r2";

const placements: WinnerPlacement[] = ["FIRST_RUNNER_UP", "WINNER", "SECOND_RUNNER_UP"];

function placementLabel(placement: WinnerPlacement, t: ReturnType<typeof getMessages>["home"]) {
    if (placement === "WINNER") return t.winner;
    return placement === "FIRST_RUNNER_UP" ? t.firstRunnerUp : t.secondRunnerUp;
}

function placementEmoji(placement: WinnerPlacement) {
    if (placement === "WINNER") return "🏆";
    return placement === "FIRST_RUNNER_UP" ? "🥈" : "🥉";
}

function formatRevealDate(value: string, locale: Locale) {
    return new Intl.DateTimeFormat(locale === "th" ? "th-TH" : "en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZone: "Asia/Bangkok",
    }).format(new Date(value));
}

function WinnerCard({
    placement,
    winner,
    locale,
}: {
    placement: WinnerPlacement;
    winner: PublicWinnerDTO | undefined;
    locale: Locale;
}) {
    const t = getMessages(locale).home;
    const isWinner = placement === "WINNER";

    return (
        <article
            className={`relative flex min-h-80 flex-1 flex-col overflow-hidden border-2 border-border p-5 sm:p-6 ${
                isWinner ? "bg-accent text-accent-foreground lg:-mt-8 lg:min-h-96 lg:p-8" : "bg-background"
            }`}
        >
            <div className="flex items-start justify-between gap-4">
                <div>
                    <p className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.18em] text-primary">
                        <span aria-hidden="true" className="text-base leading-none">
                            {placementEmoji(placement)}
                        </span>
                        {placementLabel(placement, t)}
                    </p>
                    <p className={`mt-2 font-display text-6xl font-bold leading-none ${isWinner ? "lg:text-8xl" : ""}`}>
                        {isWinner ? "01" : placement === "FIRST_RUNNER_UP" ? "02" : "03"}
                    </p>
                </div>
                <span className="font-display text-xs font-semibold uppercase tracking-widest opacity-60">
                    KBU Hackathon / 2026
                </span>
            </div>

            {winner ? (
                <>
                    <div className="relative mt-6 aspect-[16/9] overflow-hidden border-2 border-border/40 bg-foreground/10">
                        {winner.imageUrl ? (
                            <Image
                                src={winner.imageUrl}
                                alt={`${winner.teamName} project image`}
                                fill
                                unoptimized={!isOwnedR2PublicUrl(winner.imageUrl, "uploads")}
                                className="object-cover"
                                sizes="(max-width: 1024px) 100vw, 33vw"
                            />
                        ) : (
                            <div className="flex h-full items-end bg-foreground p-4 text-background">
                                <span className="font-display text-4xl font-bold leading-none">
                                    BUILD
                                    <br />
                                    SHOWCASE
                                </span>
                            </div>
                        )}
                    </div>
                    <h3 className="mt-5 font-display text-2xl font-bold leading-tight sm:text-3xl">
                        {winner.projectName}
                    </h3>
                    <p className="mt-1 font-display text-sm font-semibold opacity-75">
                        {t.projectBy} {winner.teamName}
                    </p>
                    {winner.summary ? (
                        <p className="mt-4 line-clamp-4 text-sm leading-6 opacity-80">{winner.summary}</p>
                    ) : null}
                </>
            ) : (
                <div className="mt-auto border-t-2 border-border/15 pt-5 text-sm leading-6 text-muted-foreground">
                    {t.winnersComingSoon}
                </div>
            )}
        </article>
    );
}

export async function HomeWinners({ locale }: { locale: Locale }) {
    const t = getMessages(locale).home;
    let result: Awaited<ReturnType<typeof listPublicWinners>>;

    try {
        result = await listPublicWinners();
    } catch {
        return null;
    }

    if (!result.revealAt && result.items.length === 0) return null;

    const showCelebration = result.revealed && result.items.length > 0;

    return (
        <section className="border-b-2 border-border bg-primary text-primary-foreground">
            <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20 lg:py-24">
                <div className="flex flex-col gap-5 border-b-2 border-primary-foreground/30 pb-8 sm:flex-row sm:items-end sm:justify-between">
                    <div className="max-w-xl">
                        <p className="font-display text-xs font-bold uppercase tracking-[0.2em] opacity-75">
                            KBU HACKATHON / RESULTS
                        </p>
                        <h2 className="mt-3 font-display text-[clamp(2.5rem,8vw,5.75rem)] font-bold leading-[0.86] tracking-tight">
                            {t.winnersTitle}
                        </h2>
                    </div>
                    {showCelebration && (
                        <div className="winner-celebration relative flex size-20 shrink-0 items-center justify-center self-start border-2 border-primary-foreground bg-accent text-accent-foreground sm:self-auto">
                            <span className="absolute -top-2 left-1/2 h-1 w-3 -translate-x-1/2 -rotate-12 bg-accent" />
                            <span className="absolute top-1 right-0 h-1 w-3 rotate-45 bg-accent" />
                            <span className="absolute top-1 left-0 h-1 w-3 -rotate-45 bg-accent" />
                            <Trophy className="size-10" strokeWidth={2.5} aria-hidden="true" />
                        </div>
                    )}
                </div>

                {!result.revealed ? (
                    <div className="mt-8 border-2 border-primary-foreground/40 bg-primary-foreground/10 p-6 sm:p-8">
                        <p className="font-display text-sm font-bold uppercase tracking-widest">{t.winnersReveal}</p>
                        <time
                            className="mt-3 block font-display text-2xl font-bold sm:text-4xl"
                            dateTime={result.revealAt ?? undefined}
                        >
                            {result.revealAt ? formatRevealDate(result.revealAt, locale) : t.winnersComingSoon}
                        </time>
                    </div>
                ) : (
                    <div className="mt-12 flex flex-col items-stretch gap-5 lg:flex-row lg:items-start lg:gap-6">
                        {placements.map((placement) => (
                            <WinnerCard
                                key={placement}
                                placement={placement}
                                winner={result.items.find((item) => item.placement === placement)}
                                locale={locale}
                            />
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}
