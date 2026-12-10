"use client";

import { cn } from "cn";
import { Rocket } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { winnerPresentationLinks } from "@/lib/navigation";

const MAX_TIMEOUT_MS = 2_147_000_000;
export const KICKOFF_CTA_GRACE_PERIOD_MS = 2 * 60 * 60 * 1_000;

type Props = {
    endsAt: string | null;
    initialNow: number;
    label: string;
    submissionDeadline: string | null;
};

export function KickoffFloatingCta({ endsAt, initialNow, label, submissionDeadline }: Props) {
    const pathname = usePathname();
    const [eventEnded, setEventEnded] = useState(() => {
        const cutoff = getKickoffCtaCutoff(submissionDeadline, endsAt);
        return cutoff !== null && cutoff <= initialNow;
    });

    useEffect(() => {
        const cutoff = getKickoffCtaCutoff(submissionDeadline, endsAt);
        if (cutoff === null) {
            setEventEnded(false);
            return;
        }

        let timeoutId: number | undefined;
        const updateVisibility = () => {
            const remaining = cutoff - Date.now();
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
    }, [endsAt, submissionDeadline]);

    if (
        eventEnded ||
        pathname === "/kickoff" ||
        pathname.startsWith("/kickoff/") ||
        pathname === "/first-ever" ||
        pathname === winnerPresentationLinks.podium
    ) {
        return null;
    }

    return (
        <Link
            href="/kickoff"
            className={cn(
                buttonVariants({ variant: "brand", size: "icon" }),
                "kickoff-floating-cta fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 size-16 rounded-full p-0 sm:right-6 sm:bottom-6",
            )}
        >
            <span className="relative z-10 font-display text-xs font-bold">{label}</span>
            <span aria-hidden="true" className="kickoff-rocket-orbit pointer-events-none absolute inset-0">
                <Rocket className="absolute top-0 left-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rotate-45 text-primary-foreground" />
            </span>
        </Link>
    );
}

function getKickoffCtaCutoff(submissionDeadline: string | null, endsAt: string | null): number | null {
    const submissionDeadlineMs = submissionDeadline === null ? Number.NaN : Date.parse(submissionDeadline);
    if (Number.isFinite(submissionDeadlineMs)) return submissionDeadlineMs + KICKOFF_CTA_GRACE_PERIOD_MS;

    const endsAtMs = endsAt === null ? Number.NaN : Date.parse(endsAt);
    return Number.isFinite(endsAtMs) ? endsAtMs : null;
}
