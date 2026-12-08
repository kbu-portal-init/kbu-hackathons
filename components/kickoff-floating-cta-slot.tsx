import { KickoffFloatingCta } from "@/components/kickoff-floating-cta";
import { getEventSettings } from "@/lib/data/event-settings";

type Props = {
    label: string;
};

export async function KickoffFloatingCtaSlot({ label }: Props) {
    const eventSettings = await getEventSettings();

    return (
        <KickoffFloatingCta
            endsAt={eventSettings?.endsAt ?? null}
            initialNow={Date.now()}
            label={label}
            submissionDeadline={eventSettings?.submissionDeadline ?? null}
        />
    );
}

export function KickoffFloatingCtaFallback({ label }: Props) {
    return (
        <span role="status" aria-label={label} className="sr-only">
            {label}
        </span>
    );
}
