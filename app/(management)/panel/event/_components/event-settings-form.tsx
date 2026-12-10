"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { upsertEventSettings } from "@/actions/management/event-settings";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
    type EventSettingsDTO,
    type UpsertEventSettingsInput,
    upsertEventSettingsSchema,
} from "@/lib/contracts/event-settings";
import { combineDateTimeInTimeZone, getDateTimeInputParts } from "@/lib/utils/date-format";
import { applyActionFieldErrors } from "@/lib/validation/react-hook-form";
import { DateSection } from "./date-section";
import { EventImagesSection } from "./event-images-section";
import { GeneralInfoSection } from "./general-info-section";
import { TeamConfigurationSection } from "./team-configuration-section";
import { WinnerRevealSection } from "./winner-reveal-section";

type Props = {
    settings: EventSettingsDTO | null;
    defaultDate: string;
};

export function EventSettingsForm({ settings, defaultDate }: Props) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [imageUrls, setImageUrls] = useState<string[]>(settings?.imageUrls ?? []);

    const regOpen = settings
        ? getDateTimeInputParts(settings.registrationOpensAt)
        : { date: defaultDate, time: "09:00" };
    const regClose = settings
        ? getDateTimeInputParts(settings.registrationClosesAt)
        : { date: defaultDate, time: "17:00" };
    const evtStart = settings ? getDateTimeInputParts(settings.startsAt) : { date: defaultDate, time: "09:00" };
    const evtEnd = settings ? getDateTimeInputParts(settings.endsAt) : { date: defaultDate, time: "17:00" };
    const subOpen = settings ? getDateTimeInputParts(settings.submissionOpensAt) : { date: defaultDate, time: "09:00" };
    const subDeadline = settings
        ? getDateTimeInputParts(settings.submissionDeadline)
        : { date: defaultDate, time: "17:00" };
    const winnerReveal = settings?.winnerRevealAt ? getDateTimeInputParts(settings.winnerRevealAt) : null;

    const form = useForm<UpsertEventSettingsInput>({
        // biome-ignore lint/suspicious/noExplicitAny: zodResolver preprocess causes input/output type mismatch
        resolver: zodResolver(upsertEventSettingsSchema) as any,
        defaultValues: {
            title: settings?.title ?? "",
            description: settings?.description ?? "",
            venue: settings?.venue ?? "",
            imageUrls: settings?.imageUrls ?? [],
            promoUrl: settings?.promoUrl ?? "",
            registrationOpensAt: combineDateTimeInTimeZone(regOpen.date, regOpen.time),
            registrationClosesAt: combineDateTimeInTimeZone(regClose.date, regClose.time),
            startsAt: combineDateTimeInTimeZone(evtStart.date, evtStart.time),
            endsAt: combineDateTimeInTimeZone(evtEnd.date, evtEnd.time),
            submissionOpensAt: combineDateTimeInTimeZone(subOpen.date, subOpen.time),
            submissionDeadline: combineDateTimeInTimeZone(subDeadline.date, subDeadline.time),
            winnerRevealAt: settings?.winnerRevealAt
                ? combineDateTimeInTimeZone(winnerReveal?.date ?? defaultDate, winnerReveal?.time ?? "18:00")
                : undefined,
            maxThaiTeams: settings?.maxThaiTeams ?? 5,
            maxInternationalTeams: settings?.maxInternationalTeams ?? 5,
            minTeamSize: settings?.minTeamSize ?? 2,
            maxTeamSize: settings?.maxTeamSize ?? 5,
        },
    });

    const onSubmit = (values: UpsertEventSettingsInput) => {
        startTransition(async () => {
            const result = await upsertEventSettings({ ...values, imageUrls });
            if (!result.ok) {
                applyActionFieldErrors(result.error.fieldErrors, form.setError);
                toast.error(result.error.message);
                return;
            }
            toast.success(settings ? "Event settings updated" : "Event settings created");
            router.refresh();
        });
    };

    return (
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <GeneralInfoSection control={form.control} />

            <EventImagesSection
                imageUrls={imageUrls}
                onAdd={(url) => setImageUrls((prev) => [...prev, url])}
                onRemove={(index) => setImageUrls((prev) => prev.filter((_, i) => i !== index))}
                onReorder={setImageUrls}
            />

            <div className="grid gap-8 lg:grid-cols-2">
                <DateSection
                    title="Registration period"
                    control={form.control}
                    fields={[
                        { name: "registrationOpensAt", label: "Opens at", date: regOpen.date, time: regOpen.time },
                        { name: "registrationClosesAt", label: "Closes at", date: regClose.date, time: regClose.time },
                    ]}
                />
                <DateSection
                    title="Event schedule"
                    control={form.control}
                    fields={[
                        { name: "startsAt", label: "Starts at", date: evtStart.date, time: evtStart.time },
                        { name: "endsAt", label: "Ends at", date: evtEnd.date, time: evtEnd.time },
                    ]}
                />
                <DateSection
                    title="Submission period"
                    control={form.control}
                    fields={[
                        { name: "submissionOpensAt", label: "Opens at", date: subOpen.date, time: subOpen.time },
                        {
                            name: "submissionDeadline",
                            label: "Deadline",
                            date: subDeadline.date,
                            time: subDeadline.time,
                        },
                    ]}
                />
                <TeamConfigurationSection control={form.control} />
                <WinnerRevealSection
                    control={form.control}
                    configured={Boolean(settings?.winnerRevealAt)}
                    defaultDate={winnerReveal?.date ?? defaultDate}
                    defaultTime={winnerReveal?.time ?? "18:00"}
                />
            </div>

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
                            {settings ? "Save changes" : "Create event settings"}
                        </>
                    )}
                </Button>
                {form.formState.isDirty && <p className="text-sm text-muted-foreground">You have unsaved changes.</p>}
            </div>
        </form>
    );
}
