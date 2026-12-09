"use client";

import { useEffect, useState } from "react";
import { countTeamUnreadNotifications } from "@/actions/participant/notifications";
import type { Locale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

const notificationReadEvent = "team-notification-read";

export function notifyTeamNotificationRead() {
    window.dispatchEvent(new Event(notificationReadEvent));
}

export function TeamNotificationBadge({ locale }: { locale: Locale }) {
    const [count, setCount] = useState<number | null>(null);
    const t = getMessages(locale).teamOverview;

    useEffect(() => {
        let active = true;

        const refresh = () => {
            countTeamUnreadNotifications()
                .then((nextCount) => {
                    if (active) setCount(nextCount);
                })
                .catch(() => {
                    if (active) setCount(null);
                });
        };

        refresh();
        window.addEventListener(notificationReadEvent, refresh);
        document.addEventListener("visibilitychange", refresh);

        return () => {
            active = false;
            window.removeEventListener(notificationReadEvent, refresh);
            document.removeEventListener("visibilitychange", refresh);
        };
    }, []);

    if (!count) return null;

    return (
        <span
            role="status"
            aria-label={t.unreadCount(count)}
            className="ml-auto flex min-w-5 items-center justify-center border-2 border-border bg-accent px-1 text-xs font-bold tabular-nums text-accent-foreground group-data-[collapsible=icon]:hidden"
        >
            {count > 99 ? "99+" : count}
        </span>
    );
}
