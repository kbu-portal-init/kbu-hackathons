"use client";

import { Rocket } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { hasEventEnded } from "@/lib/utils/event-time";

const MAX_TIMEOUT_MS = 2_147_000_000;

type Props = {
    endsAt: string | null;
    initialNow: number;
    label: string;
};

export function KickoffFloatingCta({ endsAt, initialNow, label }: Props) {
    const pathname = usePathname();
    const [eventEnded, setEventEnded] = useState(() => hasEventEnded(endsAt, initialNow));

    useEffect(() => {
        if (endsAt === null) {
            setEventEnded(false);
            return;
        }

        const endTimestamp = Date.parse(endsAt);
        if (!Number.isFinite(endTimestamp)) {
            setEventEnded(false);
            return;
        }

        let timeoutId: number | undefined;
        const updateVisibility = () => {
            const remaining = endTimestamp - Date.now();
            if (remaining <= 0) {
                setEventEnded(true);
                return;
            }

            setEventEnded(false);
            timeoutId = window.setTimeout(updateVisibility, Math.min(remaining, MAX_TIMEOUT_MS));
        };

        updateVisibility();
        return () => {
            if (timeoutId !== undefined) window.clearTimeout(timeoutId);
        };
    }, [endsAt]);

    if (eventEnded || pathname === "/kickoff" || pathname.startsWith("/kickoff/")) return null;

    return (
        <Link
            href="/kickoff"
            className={buttonVariants({
                variant: "brand",
                size: "lg",
                className:
                    "group fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 gap-2 sm:right-6 sm:bottom-6",
            })}
        >
            <Rocket
                aria-hidden="true"
                className="size-5 transition-transform duration-200 motion-safe:group-hover:-translate-y-1 motion-safe:group-hover:rotate-12 motion-safe:group-focus-visible:-translate-y-1 motion-safe:group-focus-visible:rotate-12"
            />
            <span>{label}</span>
        </Link>
    );
}
