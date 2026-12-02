import type { ReactNode } from "react";

// Shared fullscreen group: no SiteHeader/SiteFooter. Reused by other stage pages.
export default function StageLayout({ children }: Readonly<{ children: ReactNode }>) {
    return <div className="min-h-dvh bg-background text-foreground">{children}</div>;
}
