export type KickoffCountdown =
    | {
          status: "countdown";
          days: number;
          hours: number;
          minutes: number;
          seconds: number;
      }
    | { status: "closed" };

const SECOND_MS = 1_000;
const MINUTE_MS = 60 * SECOND_MS;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export function getKickoffCountdown(deadline: string | null, now: number | null): KickoffCountdown | null {
    if (deadline === null || now === null) return null;

    const deadlineMs = Date.parse(deadline);
    if (!Number.isFinite(deadlineMs)) return null;

    const remaining = deadlineMs - now;
    if (remaining <= 0) return { status: "closed" };

    return {
        status: "countdown",
        days: Math.floor(remaining / DAY_MS),
        hours: Math.floor(remaining / HOUR_MS) % 24,
        minutes: Math.floor(remaining / MINUTE_MS) % 60,
        seconds: Math.floor(remaining / SECOND_MS) % 60,
    };
}
