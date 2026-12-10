"use client";

import { useEffect, useState } from "react";
import type { Control } from "react-hook-form";
import { Controller } from "react-hook-form";
import { PosterPanel } from "@/components/poster-panel";
import { FieldDescription } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { UpsertEventSettingsInput } from "@/lib/contracts/event-settings";
import { combineDateTimeInTimeZone } from "@/lib/utils/date-format";
import { DateTimeField } from "./date-time-field";

export function WinnerRevealSection({
    control,
    configured,
    defaultDate,
    defaultTime,
}: {
    control: Control<UpsertEventSettingsInput>;
    configured: boolean;
    defaultDate: string;
    defaultTime: string;
}) {
    const [enabled, setEnabled] = useState(configured);

    useEffect(() => {
        setEnabled(configured);
    }, [configured]);

    return (
        <PosterPanel className="p-6 sm:col-span-2">
            <div className="flex items-start justify-between gap-5">
                <div>
                    <h2 className="font-display text-lg font-bold tracking-tight text-foreground">Winner reveal</h2>
                    <FieldDescription className="mt-1 max-w-xl">
                        Set a public reveal time. Published winners stay hidden until this time, while the homepage can
                        still show the winners as soon as the reveal passes.
                    </FieldDescription>
                </div>
                <Controller
                    name="winnerRevealAt"
                    control={control}
                    render={({ field }) => (
                        <Input
                            type="checkbox"
                            checked={enabled}
                            onChange={(event) => {
                                const checked = event.target.checked;
                                setEnabled(checked);
                                field.onChange(
                                    checked ? combineDateTimeInTimeZone(defaultDate, defaultTime) : undefined,
                                );
                            }}
                            aria-label="Enable winner reveal date"
                        />
                    )}
                />
            </div>
            {enabled ? (
                <div className="mt-5 max-w-md">
                    <DateTimeField
                        name="winnerRevealAt"
                        label="Reveal at"
                        control={control}
                        defaultDate={defaultDate}
                        defaultTime={defaultTime}
                    />
                </div>
            ) : (
                <p className="mt-5 text-sm text-muted-foreground">
                    No reveal gate configured. Published winners show immediately.
                </p>
            )}
        </PosterPanel>
    );
}
