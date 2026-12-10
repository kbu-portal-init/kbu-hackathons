"use client";

import { RealtimeProvider } from "@upstash/realtime/client";
import type { ReactNode } from "react";

export function WinnerStageProvider({ children }: { children: ReactNode }) {
    return (
        <RealtimeProvider api={{ url: "/api/realtime", withCredentials: true }} maxReconnectAttempts={8}>
            {children}
        </RealtimeProvider>
    );
}
