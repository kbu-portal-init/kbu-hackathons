import { MonitorPlay } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { winnerPresentationLinks } from "@/lib/navigation";

export function WinnerPodiumLaunchButton({
    readyCount,
    isLoading = false,
}: {
    readyCount: number | null;
    isLoading?: boolean;
}) {
    const available = !isLoading && readyCount === 3;
    const description = isLoading
        ? "Checking stage readiness..."
        : readyCount === null
          ? "Could not check readiness. Refresh to retry."
          : available
            ? "Opens in a new tab"
            : `${readyCount} of 3 placements ready`;

    return (
        <div className="flex flex-col gap-2 sm:w-72">
            {available ? (
                <Link
                    href={winnerPresentationLinks.podium}
                    target="_blank"
                    rel="noopener noreferrer"
                    prefetch={false}
                    aria-describedby="winner-podium-readiness"
                    className={buttonVariants({
                        variant: "outline",
                        size: "lg",
                        className: "focus-visible:outline-solid",
                    })}
                >
                    <MonitorPlay aria-hidden="true" data-icon="inline-start" />
                    Open winners podium
                </Link>
            ) : (
                <Button variant="outline" size="lg" disabled aria-describedby="winner-podium-readiness">
                    <MonitorPlay aria-hidden="true" data-icon="inline-start" />
                    Open winners podium
                </Button>
            )}
            <p id="winner-podium-readiness" role="status" className="min-h-5 text-sm text-muted-foreground">
                {description}
            </p>
        </div>
    );
}
