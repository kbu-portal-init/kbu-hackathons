"use client";

import { createRealtime } from "@upstash/realtime/client";
import type { WinnerShowRealtimeEvents } from "@/lib/contracts/winners";

export const { useRealtime: useWinnerShowRealtime } = createRealtime<WinnerShowRealtimeEvents>();
