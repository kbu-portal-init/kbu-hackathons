import type { ReactNode } from "react";
import { StageHeader } from "./_components/stage-chrome";

// Shared fullscreen group: fixed stage header, no public site header or footer.
export default function StageLayout({ children }: Readonly<{ children: ReactNode }>) {
    return (
        <div className="min-h-dvh bg-background text-foreground">
            <StageHeader />
            {children}
        </div>
    );
}
