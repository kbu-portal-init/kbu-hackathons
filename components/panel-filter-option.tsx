"use client";

import { cn } from "cn";
import { Check } from "lucide-react";

type Props = {
    active: boolean;
    label: string;
    shortLabel: string;
    count: number;
    onClick: () => void;
};

export function PanelFilterOption({ active, label, shortLabel, count, onClick }: Props) {
    return (
        // biome-ignore lint/a11y/useSemanticElements: custom radio-styled filter button
        <button
            type="button"
            role="radio"
            aria-checked={active}
            onClick={onClick}
            className={cn(
                "flex min-h-11 cursor-pointer items-center justify-between gap-2 border-2 px-2.5 py-2 text-left transition-colors",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                active
                    ? "border-border bg-foreground text-background"
                    : "border-border/30 bg-card text-foreground hover:border-border hover:bg-accent/30 active:translate-y-px",
            )}
        >
            <span className="flex min-w-0 items-center gap-2">
                <span
                    aria-hidden
                    className={cn(
                        "grid size-4 shrink-0 place-items-center border-2",
                        active ? "border-background bg-background text-foreground" : "border-border/50",
                    )}
                >
                    {active && <Check className="size-3" strokeWidth={3} />}
                </span>
                <span className="truncate font-display text-xs font-semibold tracking-wide uppercase">
                    <span className="sm:hidden">{shortLabel}</span>
                    <span className="hidden sm:inline">{label}</span>
                </span>
            </span>
            <span
                className={cn(
                    "shrink-0 px-1.5 py-0.5 font-display text-xs font-semibold tabular-nums",
                    active ? "bg-background/20" : "bg-muted text-muted-foreground",
                )}
            >
                {count}
            </span>
        </button>
    );
}
