"use client";

import { enUS } from "date-fns/locale";
import { CalendarIcon, Clock } from "lucide-react";
import { useEffect, useState } from "react";
import type { Control } from "react-hook-form";
import { Controller } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { UpsertEventSettingsInput } from "@/lib/contracts/event-settings";
import { combineDateTimeInTimeZone, formatDateForDisplay, formatTimeForDisplay } from "@/lib/utils/date-format";

type Props = {
    name:
        | "registrationOpensAt"
        | "registrationClosesAt"
        | "startsAt"
        | "endsAt"
        | "submissionOpensAt"
        | "submissionDeadline"
        | "winnerRevealAt";
    label: string;
    control: Control<UpsertEventSettingsInput>;
    defaultDate: string;
    defaultTime: string;
};

function getLocalCalendarDate(date: string): Date {
    const [year, month, day] = date.split("-").map(Number);
    return new Date(year, month - 1, day);
}

function toDateInputValue(date: Date): string {
    const year = String(date.getFullYear()).padStart(4, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

export function DateTimeField({ name, label, control, defaultDate, defaultTime }: Props) {
    const [date, setDate] = useState(defaultDate);
    const [time, setTime] = useState(defaultTime);
    const selectedDate = getLocalCalendarDate(date);

    useEffect(() => {
        setDate(defaultDate);
        setTime(defaultTime);
    }, [defaultDate, defaultTime]);

    return (
        <Controller
            name={name}
            control={control}
            render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                    <FieldLabel>{label}</FieldLabel>
                    <Popover>
                        <PopoverTrigger
                            render={
                                <Button
                                    variant="outline"
                                    type="button"
                                    className="w-full justify-start gap-2 text-left font-normal"
                                />
                            }
                        >
                            <CalendarIcon data-icon="inline-start" className="shrink-0 text-muted-foreground" />
                            <span className="flex-1 truncate">{formatDateForDisplay(date)}</span>
                            <span className="shrink-0 text-muted-foreground">
                                {time ? formatTimeForDisplay(time) : "Select time"}
                            </span>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                            <div className="sm:flex">
                                <Calendar
                                    mode="single"
                                    locale={enUS}
                                    selected={selectedDate}
                                    onSelect={(selected) => {
                                        if (selected) {
                                            const selectedDateValue = toDateInputValue(selected);
                                            setDate(selectedDateValue);
                                            field.onChange(
                                                time ? combineDateTimeInTimeZone(selectedDateValue, time) : undefined,
                                            );
                                        }
                                    }}
                                />
                                <div className="flex w-48 flex-col border-l border-border/15 p-3">
                                    <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                                        <Clock className="size-3" />
                                        Time
                                    </div>
                                    <Input
                                        type="time"
                                        value={time}
                                        required
                                        onChange={(e) => {
                                            const t = e.target.value;
                                            if (!t) return;
                                            setTime(t);
                                            field.onChange(combineDateTimeInTimeZone(date, t));
                                        }}
                                        className="mt-2 h-8 text-xs"
                                    />
                                </div>
                            </div>
                        </PopoverContent>
                    </Popover>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
            )}
        />
    );
}
