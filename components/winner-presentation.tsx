import { cn } from "cn";
import { Award, Trophy } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import type { WinnerPlacement } from "@/lib/contracts/winners";

export function WinnerPresentationShell({
    placement,
    headerAside,
    children,
}: {
    placement?: WinnerPlacement;
    headerAside: ReactNode;
    children: ReactNode;
}) {
    return (
        <main
            data-winner-preview={placement ?? ""}
            className="relative isolate flex min-h-dvh flex-col overflow-x-clip bg-background text-foreground"
        >
            <div aria-hidden="true" className="pointer-events-none fixed inset-0">
                <Image
                    src="/images/kbu.webp"
                    alt=""
                    fill
                    sizes="100vw"
                    loading="eager"
                    className="object-cover object-[65%_center] lg:object-center"
                />
                <div className="absolute inset-0 bg-[image:var(--winner-preview-scrim)]" />
            </div>
            <header className="relative z-10 flex flex-wrap items-start justify-between gap-6 p-5 sm:p-8 lg:px-12 lg:py-10">
                <p className="flex items-stretch gap-3 font-display font-bold uppercase sm:gap-4">
                    <span className="flex flex-col justify-center text-2xl leading-[0.95] tracking-tight sm:text-3xl">
                        <span>KBU</span>
                        <span>Hackathon</span>
                    </span>
                    <span className="flex items-center bg-primary px-3 py-3 text-2xl leading-none tracking-tight text-primary-foreground sm:px-4 sm:text-3xl">
                        2026
                    </span>
                </p>
                {headerAside}
            </header>
            {children}
        </main>
    );
}

export function WinnerAwardIcon({
    placement,
    className,
    strokeWidth = 1.75,
}: {
    placement: WinnerPlacement;
    className?: string;
    strokeWidth?: number;
}) {
    const Icon = placement === "WINNER" ? Trophy : Award;
    return <Icon className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}

export function WinnerPlacementBadge({
    placement,
    label,
    className,
}: {
    placement: WinnerPlacement;
    label: string;
    className?: string;
}) {
    return (
        <Badge
            data-winner-placement={placement}
            variant="accent"
            className={cn(
                "h-auto max-w-full gap-3 rounded-none border-accent px-4 py-3 font-display text-base font-bold uppercase sm:px-5 sm:text-xl",
                className,
            )}
        >
            <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center sm:size-7">
                <WinnerAwardIcon placement={placement} className="size-full" />
            </span>
            {label}
        </Badge>
    );
}
