"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { LanguageSwitcher } from "@/components/language-switcher";
import type { Locale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";
import { StageMusicToggle } from "./stage-music-toggle";

const actionClassName =
    "inline-flex min-h-9 cursor-pointer items-center gap-1.5 border-2 border-transparent px-2 font-display text-xs font-semibold text-primary-foreground transition-colors hover:border-primary-foreground/40 hover:bg-primary-foreground/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground sm:text-sm";

export function StageHeader() {
    return (
        <header className="fixed inset-x-0 top-0 z-40 flex h-12 items-center justify-center bg-primary px-4 sm:h-14">
            <span className="font-display text-lg font-semibold tracking-wider text-primary-foreground sm:text-xl sm:tracking-widest">
                KBU Hackathon 2026
            </span>
        </header>
    );
}

export function StageFooter({ locale }: { locale: Locale }) {
    const t = getMessages(locale).common;

    return (
        <footer className="fixed inset-x-0 bottom-0 z-40 bg-primary px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-6">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-2">
                <Link href="/" className={actionClassName}>
                    <ArrowLeft aria-hidden="true" className="size-4" />
                    <span>{t.backHome}</span>
                </Link>
                <StageMusicToggle locale={locale} />
                <LanguageSwitcher
                    locale={locale}
                    className="border-primary-foreground/40 [&_button[aria-pressed=false]]:text-primary-foreground"
                />
            </div>
        </footer>
    );
}
