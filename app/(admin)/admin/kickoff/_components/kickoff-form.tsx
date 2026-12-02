"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { updateKickoff } from "@/actions/admin/kickoff";
import { PosterPanel } from "@/components/poster-panel";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import type { KickoffConfigDTO, UpdateKickoffInput } from "@/lib/contracts/kickoff";
import { updateKickoffSchema } from "@/lib/contracts/kickoff";
import { combineDateTimeInTimeZone, getDateInputValue, getDateTimeInputParts } from "@/lib/utils/date-format";
import { applyActionFieldErrors } from "@/lib/validation/react-hook-form";

type Props = {
    config: KickoffConfigDTO | null;
};

export function KickoffForm({ config }: Props) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();

    const reveal = config
        ? getDateTimeInputParts(config.revealAt)
        : { date: getDateInputValue(new Date()), time: "09:00" };

    const form = useForm<UpdateKickoffInput>({
        // biome-ignore lint/suspicious/noExplicitAny: zodResolver preprocess causes input/output type mismatch
        resolver: zodResolver(updateKickoffSchema) as any,
        defaultValues: {
            revealAt: combineDateTimeInTimeZone(reveal.date, reveal.time),
            headline: config?.headline ?? "",
            subtitle: config?.subtitle ?? "",
            detail: config?.detail ?? "",
        },
    });

    const onSubmit = (values: UpdateKickoffInput) => {
        startTransition(async () => {
            const result = await updateKickoff(values);
            if (!result.ok) {
                applyActionFieldErrors(result.error.fieldErrors, form.setError);
                toast.error(result.error.message);
                return;
            }
            toast.success(config ? "Kickoff configuration updated" : "Kickoff configuration created");
            router.refresh();
        });
    };

    return (
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <PosterPanel className="space-y-6 p-6">
                <div>
                    <h2 className="font-display text-lg font-bold text-foreground">Reveal schedule</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        The stage switches from countdown to reveal at this time (Asia/Bangkok).
                    </p>
                </div>
                <Controller
                    name="revealAt"
                    control={form.control}
                    render={({ field, fieldState }) => {
                        const parts = getDateTimeInputParts(field.value);
                        return (
                            <Field data-invalid={fieldState.invalid}>
                                <FieldLabel htmlFor="kickoff-reveal-at">Reveal date and time</FieldLabel>
                                <Input
                                    id="kickoff-reveal-at"
                                    type="datetime-local"
                                    value={`${parts.date}T${parts.time}`}
                                    onChange={(event) => {
                                        const value = event.target.value;
                                        if (!value.includes("T")) return;
                                        const [date, time] = value.split("T");
                                        if (time?.length !== 5) return;
                                        try {
                                            field.onChange(combineDateTimeInTimeZone(date, time));
                                        } catch {
                                            // Incomplete input while typing; keep the last valid value.
                                        }
                                    }}
                                />
                                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                            </Field>
                        );
                    }}
                />
            </PosterPanel>

            <PosterPanel className="space-y-6 p-6">
                <div>
                    <h2 className="font-display text-lg font-bold text-foreground">Reveal content</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Shown on the stage after the reveal time. Nothing is exposed before then.
                    </p>
                </div>
                <Controller
                    name="headline"
                    control={form.control}
                    render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                            <FieldLabel htmlFor="kickoff-headline">Headline</FieldLabel>
                            <Input id="kickoff-headline" placeholder="Let the hackathon begin" {...field} />
                            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                        </Field>
                    )}
                />
                <Controller
                    name="subtitle"
                    control={form.control}
                    render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                            <FieldLabel htmlFor="kickoff-subtitle">Subtitle (optional)</FieldLabel>
                            <Input
                                id="kickoff-subtitle"
                                placeholder="KBU Hackathon 2026 is officially open"
                                {...field}
                            />
                            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                        </Field>
                    )}
                />
                <Controller
                    name="detail"
                    control={form.control}
                    render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                            <FieldLabel htmlFor="kickoff-detail">Details (optional)</FieldLabel>
                            <Textarea
                                id="kickoff-detail"
                                rows={4}
                                placeholder="Any extra details the audience should see on the stage"
                                {...field}
                            />
                            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                        </Field>
                    )}
                />
            </PosterPanel>

            <Separator />
            <div className="flex items-center gap-3">
                <Button
                    variant="default"
                    type="submit"
                    disabled={isPending}
                    className="border-2 border-border bg-foreground font-display text-sm font-semibold text-background hover:bg-accent hover:text-accent-foreground"
                >
                    {isPending ? (
                        <>
                            <Loader2 data-icon="inline-start" className="animate-spin" />
                            Saving...
                        </>
                    ) : (
                        <>
                            <Save data-icon="inline-start" />
                            {config ? "Save changes" : "Create kickoff configuration"}
                        </>
                    )}
                </Button>
                {form.formState.isDirty && <p className="text-sm text-muted-foreground">You have unsaved changes.</p>}
            </div>
        </form>
    );
}
