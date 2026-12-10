import Image from "next/image";
import { getEventSettings } from "@/lib/data/event-settings";
import type { Locale } from "@/lib/i18n/config";
import { getMessages, type Messages } from "@/lib/i18n/messages";
import { getLocale } from "@/lib/i18n/server";
import { FirstEverControls } from "./first-ever-controls";

function formatDateRange(start: string, end: string, locale: Locale): string {
    const formatter = new Intl.DateTimeFormat(locale === "th" ? "th-TH" : "en-GB", {
        day: "numeric",
        month: "short",
        timeZone: "Asia/Bangkok",
    });

    return `${formatter.format(new Date(start))} - ${formatter.format(new Date(end))}`;
}

export async function FirstEverStage() {
    const [event, locale] = await Promise.all([getEventSettings(), getLocale()]);
    const stageAudio = getMessages(locale).stageAudio;

    if (!event) return <FirstEverStageEmpty locale={locale} stageAudio={stageAudio} />;

    return (
        <FirstEverStageLayout
            dateRange={formatDateRange(event.startsAt, event.endsAt, locale)}
            startsAt={event.startsAt}
            venue={event.venue?.trim() || "Romklao Campus"}
            locale={locale}
            stageAudio={stageAudio}
        />
    );
}

function FirstEverStageLayout({
    dateRange,
    startsAt,
    venue,
    locale,
    stageAudio,
}: {
    dateRange: string;
    startsAt: string;
    venue: string;
    locale: Locale;
    stageAudio: Messages["stageAudio"];
}) {
    return (
        <>
            <main aria-keyshortcuts="F8" className="relative min-h-dvh overflow-hidden bg-background text-foreground">
                <figure className="absolute inset-0 overflow-hidden">
                    <Image
                        src="/images/kbu.webp"
                        alt="Kasem Bundit University Romklao Campus"
                        fill
                        priority
                        className="object-cover object-[68%_center]"
                        sizes="100vw"
                    />
                    <div aria-hidden="true" className="absolute inset-0 bg-background/68 lg:bg-background/20" />
                </figure>

                <div
                    aria-hidden="true"
                    className="absolute inset-y-5 right-5 hidden w-[42vw] border-2 border-background/80 lg:block"
                />

                <div className="relative z-10 flex min-h-dvh items-center px-4 py-5 sm:px-8 sm:py-8 lg:px-[clamp(3rem,7vw,8rem)]">
                    <section className="relative w-full max-w-3xl">
                        <div aria-hidden="true" className="absolute inset-0 translate-x-3 translate-y-3 bg-primary" />
                        <div className="relative border-2 border-foreground bg-background px-6 py-8 sm:px-10 sm:py-12 lg:px-14 lg:py-14">
                            <header className="flex flex-col items-center gap-3 border-b-2 border-foreground/25 pb-5 text-center">
                                <p className="font-display text-[clamp(1.1rem,2vw,1.5rem)] font-bold tracking-tight">
                                    KBU Hackathon 2026
                                </p>
                                <p className="max-w-[30rem] text-sm font-semibold leading-6 text-muted-foreground">
                                    Kasem Bundit University (Romklao Campus)
                                </p>
                            </header>

                            <div className="first-ever-title-reveal py-12 sm:py-16 lg:py-20">
                                <p className="font-display text-[clamp(1.7rem,4vw,3.5rem)] font-bold leading-none text-primary">
                                    First Ever
                                </p>
                                <h1 className="mt-4 max-w-4xl font-display text-[clamp(3.4rem,9vw,8rem)] font-bold leading-[0.78] tracking-[-0.07em] text-foreground sm:mt-6">
                                    Hackathon
                                </h1>
                            </div>

                            <div className="grid gap-7 border-t-2 border-foreground/25 pt-6 sm:grid-cols-[minmax(12rem,0.9fr)_minmax(0,1.1fr)] sm:gap-10">
                                <div>
                                    <p className="font-display text-sm font-bold text-muted-foreground sm:text-base">
                                        Dates
                                    </p>
                                    <time
                                        className="mt-2 block text-base font-bold leading-7 text-foreground sm:text-lg sm:leading-8"
                                        dateTime={startsAt}
                                    >
                                        {dateRange}
                                    </time>
                                </div>
                                <div className="max-w-md">
                                    <p className="font-display text-sm font-bold text-muted-foreground sm:text-base">
                                        Venue
                                    </p>
                                    <p className="mt-2 text-base font-bold leading-7 text-foreground sm:text-lg sm:leading-8">
                                        {venue}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </section>
                </div>
            </main>
            <FirstEverControls locale={locale} audioLabels={stageAudio} />
        </>
    );
}

function FirstEverStageEmpty({ locale, stageAudio }: { locale: Locale; stageAudio: Messages["stageAudio"] }) {
    return (
        <>
            <main
                aria-keyshortcuts="F8"
                className="flex min-h-dvh items-center justify-center bg-background px-6 py-12 text-center text-foreground"
            >
                <div className="max-w-2xl">
                    <span aria-hidden="true" className="mx-auto mb-8 block size-4 bg-primary" />
                    <p className="font-display text-sm font-bold text-primary">KBU Hackathon 2026</p>
                    <h1 className="mt-4 font-display text-[clamp(3rem,10vw,7rem)] font-bold leading-[0.85] tracking-[-0.06em]">
                        First Ever Hackathon
                    </h1>
                    <p className="mx-auto mt-8 max-w-md text-base leading-7 text-muted-foreground">
                        Event dates and venue will appear here when the event settings are published.
                    </p>
                </div>
            </main>
            <FirstEverControls locale={locale} audioLabels={stageAudio} />
        </>
    );
}

export function FirstEverStageSkeleton() {
    return (
        <main
            className="flex min-h-dvh items-center bg-background px-4 py-5 text-foreground sm:px-8 sm:py-8 lg:px-[clamp(3rem,7vw,8rem)]"
            role="status"
            aria-label="Loading event display"
        >
            <section className="w-full max-w-3xl border-2 border-foreground bg-card px-6 py-8 sm:px-10 sm:py-12 lg:px-14 lg:py-14">
                <div className="h-6 w-56 animate-pulse bg-foreground/15" />
                <div className="mt-24 h-[clamp(10rem,24vw,18rem)] max-w-3xl animate-pulse bg-foreground/10" />
                <p className="mt-8 font-display text-sm font-semibold text-muted-foreground">Loading event details</p>
            </section>
        </main>
    );
}
