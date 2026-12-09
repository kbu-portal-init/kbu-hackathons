import Image from "next/image";
import type { PublicWinnerDTO, WinnerPlacement } from "@/lib/contracts/winners";
import { listPublicWinners } from "@/lib/data/winners";
import type { Locale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

const placements: WinnerPlacement[] = ["FIRST_RUNNER_UP", "WINNER", "SECOND_RUNNER_UP"];

function placementLabel(placement: WinnerPlacement, t: ReturnType<typeof getMessages>["home"]) {
    if (placement === "WINNER") return t.winner;
    return placement === "FIRST_RUNNER_UP" ? t.firstRunnerUp : t.secondRunnerUp;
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
                    <p className="font-display text-xs font-bold uppercase tracking-[0.18em] text-primary">
                        {placementLabel(placement, t)}
                    </p>
                    <p className={`mt-2 font-display text-6xl font-bold leading-none ${isWinner ? "lg:text-8xl" : ""}`}>
                        {isWinner ? "01" : placement === "FIRST_RUNNER_UP" ? "02" : "03"}
                    </p>
                </div>
                <span className="font-display text-xs font-semibold uppercase tracking-widest opacity-60">
                    KBU / 26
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
                        {winner.teamName}
                    </h3>
                    <p className="mt-1 font-display text-sm font-semibold opacity-75">
                        {t.projectBy} {winner.projectName}
                    </p>
                    <p className="mt-4 line-clamp-4 text-sm leading-6 opacity-80">{winner.summary}</p>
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

    const revealAt = result.revealAt ? new Date(result.revealAt).getTime() : null;
    const revealed = revealAt === null || revealAt <= Date.now();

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
                    <p className="max-w-sm text-base leading-7 text-primary-foreground/80 sm:text-right">
                        {t.winnersIntro}
                    </p>
                </div>

                {!revealed ? (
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
