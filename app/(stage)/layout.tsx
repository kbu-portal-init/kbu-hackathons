import type { ReactNode } from "react";
import { getLocale } from "@/lib/i18n/server";
import { StageFooter, StageHeader } from "./_components/stage-chrome";

// Shared fullscreen group: fixed stage chrome, no SiteHeader/SiteFooter.
// Reused by other stage pages.
export default async function StageLayout({ children }: Readonly<{ children: ReactNode }>) {
    const locale = await getLocale();

    return (
        <div className="min-h-dvh bg-background text-foreground">
            <StageHeader />
            {children}
            <StageFooter locale={locale} />
        </div>
    );
}
