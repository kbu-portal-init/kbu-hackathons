"use client";

import { ArrowLeft, Eye, EyeOff, FileText, FileX } from "lucide-react";
import Link from "next/link";
import { memo } from "react";
import { LanguageSwitcher } from "@/components/language-switcher";
import type { Locale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";
import { StageMusicToggle } from "./stage-music-toggle";

type Props = {
    hidden: boolean;
    locale: Locale;
    profilesEnabled: boolean;
    profilesVisible: boolean;
    onToggleProfiles: () => void;
    detailsEnabled: boolean;
    detailsVisible: boolean;
    onToggleDetails: () => void;
    themeOptions?: ReadonlyArray<{
        id: string;
        label: string;
        swatchClassName: string;
    }>;
    selectedThemeId?: string;
    onSelectTheme?: (themeId: string) => void;
    audioSrc?: string;
    audioOptions?: ReadonlyArray<{
        id: string;
        label: string;
        audioSrc: string;
    }>;
};

const actionClassName =
    "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 border-2 border-transparent px-1.5 font-display text-xs font-semibold text-primary-foreground transition-colors hover:border-primary-foreground/40 hover:bg-primary-foreground/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground sm:min-h-9 sm:min-w-0 sm:justify-start sm:px-2 sm:text-sm";

export const StageFooter = memo(function StageFooter({
    hidden,
    locale,
    profilesEnabled,
    profilesVisible,
    onToggleProfiles,
    detailsEnabled,
    detailsVisible,
    onToggleDetails,
    themeOptions,
    selectedThemeId,
    onSelectTheme,
    audioSrc,
    audioOptions,
}: Props) {
    const t = getMessages(locale);
    const profileLabel = profilesVisible ? t.kickoff.hideTeamBubbles : t.kickoff.showTeamBubbles;
    const detailsLabel = detailsVisible ? t.kickoff.hideDetails : t.kickoff.showDetails;

    return (
        <footer
            hidden={hidden}
            className="fixed inset-x-0 bottom-0 z-40 bg-primary px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-6"
        >
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-1 sm:gap-2">
                <Link href="/" aria-label={t.common.backHome} className={actionClassName}>
                    <ArrowLeft aria-hidden="true" className="size-4" />
                    <span className="sr-only sm:not-sr-only">{t.common.backHome}</span>
                </Link>
                {profilesEnabled && (
                    <button
                        type="button"
                        aria-label={profileLabel}
                        aria-pressed={profilesVisible}
                        onClick={onToggleProfiles}
                        className={`${actionClassName} whitespace-nowrap`}
                    >
                        {profilesVisible ? (
                            <EyeOff aria-hidden="true" className="size-4 shrink-0" />
                        ) : (
                            <Eye aria-hidden="true" className="size-4 shrink-0" />
                        )}
                        <span className="sr-only sm:not-sr-only">{profileLabel}</span>
                    </button>
                )}
                {detailsEnabled && (
                    <button
                        type="button"
                        aria-label={detailsLabel}
                        aria-pressed={detailsVisible}
                        onClick={onToggleDetails}
                        className={`${actionClassName} whitespace-nowrap`}
                    >
                        {detailsVisible ? (
                            <FileX aria-hidden="true" className="size-4 shrink-0" />
                        ) : (
                            <FileText aria-hidden="true" className="size-4 shrink-0" />
                        )}
                        <span className="sr-only sm:not-sr-only">{detailsLabel}</span>
                    </button>
                )}
                {themeOptions && onSelectTheme && selectedThemeId && (
                    <fieldset
                        aria-label={t.kickoff.themePickerLabel}
                        className="flex items-center border-2 border-primary-foreground/35"
                    >
                        {themeOptions.map((option) => {
                            const selected = option.id === selectedThemeId;
                            return (
                                <button
                                    key={option.id}
                                    type="button"
                                    aria-label={`${t.kickoff.themePickerLabel}: ${option.label}`}
                                    aria-pressed={selected}
                                    title={option.label}
                                    onClick={() => onSelectTheme(option.id)}
                                    className={`inline-flex min-h-10 min-w-10 cursor-pointer items-center justify-center border-r-2 border-primary-foreground/35 px-2 font-display text-xs font-semibold transition-colors last:border-r-0 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary-foreground sm:min-h-8 sm:min-w-0 sm:px-2.5 ${selected ? "bg-primary-foreground text-primary" : "text-primary-foreground hover:bg-primary-foreground/10"}`}
                                >
                                    <span
                                        aria-hidden="true"
                                        className={`size-2.5 border border-current sm:mr-1.5 ${option.swatchClassName}`}
                                    />
                                    <span className="sr-only sm:not-sr-only">{option.label}</span>
                                </button>
                            );
                        })}
                    </fieldset>
                )}
                {audioOptions?.length ? (
                    audioOptions.map((option) => (
                        <StageMusicToggle
                            key={option.id}
                            audioSrc={option.audioSrc}
                            exclusiveGroup="stage-footer-audio"
                            exclusiveId={option.id}
                            label={option.label}
                            locale={locale}
                        />
                    ))
                ) : (
                    <StageMusicToggle audioSrc={audioSrc} locale={locale} />
                )}
                <LanguageSwitcher
                    locale={locale}
                    className="border-primary-foreground/40 [&_button[aria-pressed=false]]:text-primary-foreground"
                />
            </div>
        </footer>
    );
});
