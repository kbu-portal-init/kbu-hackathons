import type { ReactNode } from "react";
import { WinnerStageProvider } from "./_components/winner-stage-provider";

export default function WinnerStageLayout({ children }: Readonly<{ children: ReactNode }>) {
    return <WinnerStageProvider>{children}</WinnerStageProvider>;
}
