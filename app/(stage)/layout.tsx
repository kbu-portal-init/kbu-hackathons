import type { ReactNode } from "react";

// Shared fullscreen group: no public site header or footer.
export default function StageLayout({ children }: Readonly<{ children: ReactNode }>) {
    return <div className="min-h-dvh bg-background text-foreground">{children}</div>;
}
