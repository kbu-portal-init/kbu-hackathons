import "server-only";

import { Realtime } from "@upstash/realtime";
import { Redis } from "@upstash/redis";
import { z } from "zod";
import type { WinnerChangedEvent, WinnerShowEvent } from "@/lib/contracts/winners";

export const WINNER_SHOW_CHANNEL = "winner-show-2026";

const winnerShowSchema = {
    "winner-show": {
        changed: z.object({
            phase: z.enum(["IDLE", "OPEN", "REVEAL", "FINISHED"]),
            activePlacement: z.enum(["FIRST_RUNNER_UP", "WINNER", "SECOND_RUNNER_UP"]).nullable(),
            revision: z.number().int(),
        }),
    },
    winner: {
        changed: z.object({
            placements: z.array(z.enum(["FIRST_RUNNER_UP", "WINNER", "SECOND_RUNNER_UP"])).min(1),
        }),
    },
};

const redis =
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
        ? new Redis({ url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN })
        : null;

export const winnerShowRealtime = redis
    ? new Realtime({ redis, schema: winnerShowSchema, history: { maxLength: 20, expireAfterSecs: 86_400 } })
    : null;

export async function publishWinnerShowEvent(data: WinnerShowEvent) {
    if (!winnerShowRealtime) return;

    try {
        await winnerShowRealtime.channel(WINNER_SHOW_CHANNEL).emit("winner-show.changed", data);
    } catch (error) {
        console.warn("Winner show realtime event could not be published", error);
    }
}

export async function publishWinnerChangedEvent(data: WinnerChangedEvent) {
    if (!winnerShowRealtime) return;

    try {
        await winnerShowRealtime.channel(WINNER_SHOW_CHANNEL).emit("winner.changed", data);
    } catch (error) {
        console.warn("Winner realtime event could not be published", error);
    }
}
