import { PosterPanel } from "@/components/poster-panel";
import { Skeleton } from "@/components/ui/skeleton";

type SkeletonProps = { header?: boolean };

function HeadingBars() {
    return (
        <div className="space-y-3">
            <Skeleton className="h-4 w-40 bg-foreground/10" />
            <Skeleton className="h-8 w-64 max-w-full bg-primary/20" />
            <Skeleton className="h-4 w-96 max-w-full bg-foreground/10" />
        </div>
    );
}

function StatusRegion({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div role="status" aria-label={label}>
            <span className="sr-only">{label}</span>
            {children}
        </div>
    );
}

export function DashboardListSkeleton({ header = false }: SkeletonProps) {
    return (
        <StatusRegion label="Loading list">
            <div className="space-y-6">
                {header ? <HeadingBars /> : null}
                <div className="flex flex-wrap gap-2">
                    {["one", "two", "three", "four"].map((key) => (
                        <Skeleton className="h-9 w-24 bg-foreground/10" key={key} />
                    ))}
                </div>
                <PosterPanel className="border-border/15 p-6">
                    <Skeleton className="h-6 w-44 bg-foreground/10" />
                    <div className="mt-6 space-y-4">
                        {["one", "two", "three", "four", "five"].map((key) => (
                            <Skeleton className="h-12 w-full bg-foreground/10" key={key} />
                        ))}
                    </div>
                </PosterPanel>
                <div className="flex justify-end">
                    <Skeleton className="h-9 w-56 bg-foreground/10" />
                </div>
            </div>
        </StatusRegion>
    );
}

export function DashboardFormSkeleton({ header = false }: SkeletonProps) {
    return (
        <StatusRegion label="Loading form">
            <div className="space-y-6">
                {header ? <HeadingBars /> : null}
                <PosterPanel className="space-y-8 border-border/15 p-6">
                    <div className="space-y-3">
                        <Skeleton className="h-5 w-40 bg-primary/20" />
                        <Skeleton className="h-4 w-72 max-w-full bg-foreground/10" />
                    </div>
                    <div className="grid gap-5 sm:grid-cols-2">
                        {["one", "two", "three", "four"].map((key) => (
                            <div className="space-y-2" key={key}>
                                <Skeleton className="h-4 w-24 bg-foreground/10" />
                                <Skeleton className="h-10 w-full bg-foreground/10" />
                            </div>
                        ))}
                    </div>
                    <div className="space-y-2">
                        <Skeleton className="h-4 w-24 bg-foreground/10" />
                        <Skeleton className="h-24 w-full bg-foreground/10" />
                    </div>
                </PosterPanel>
                <div className="flex justify-end gap-3">
                    <Skeleton className="h-10 w-28 bg-primary/20" />
                </div>
            </div>
        </StatusRegion>
    );
}

export function DashboardDetailSkeleton() {
    return (
        <StatusRegion label="Loading details">
            <div className="space-y-6">
                <div className="flex items-center gap-4">
                    <Skeleton className="h-9 w-24 bg-foreground/10" />
                    <div className="space-y-2">
                        <Skeleton className="h-7 w-56 max-w-full bg-primary/20" />
                        <Skeleton className="h-4 w-32 bg-foreground/10" />
                    </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                    {["one", "two", "three", "four", "five", "six"].map((key) => (
                        <div className="space-y-2" key={key}>
                            <Skeleton className="h-3 w-20 bg-foreground/10" />
                            <Skeleton className="h-5 w-28 max-w-full bg-foreground/10" />
                        </div>
                    ))}
                </div>
                <PosterPanel className="border-border/15 p-6">
                    <Skeleton className="h-5 w-40 bg-foreground/10" />
                    <div className="mt-4 space-y-3">
                        {["one", "two", "three", "four", "five"].map((key) => (
                            <Skeleton className="h-10 w-full bg-foreground/10" key={key} />
                        ))}
                    </div>
                </PosterPanel>
                <PosterPanel className="border-border/15 p-6">
                    <Skeleton className="h-5 w-36 bg-foreground/10" />
                    <div className="mt-4 space-y-3">
                        {["one", "two"].map((key) => (
                            <Skeleton className="h-10 w-full bg-foreground/10" key={key} />
                        ))}
                    </div>
                </PosterPanel>
            </div>
        </StatusRegion>
    );
}

export function DashboardOverviewSkeleton() {
    return (
        <StatusRegion label="Loading team overview">
            <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {["one", "two", "three", "four"].map((key) => (
                        <PosterPanel className="space-y-3 border-border/15 p-5" key={key}>
                            <Skeleton className="h-4 w-24 bg-foreground/10" />
                            <Skeleton className="h-6 w-32 max-w-full bg-primary/20" />
                        </PosterPanel>
                    ))}
                </div>
                <PosterPanel className="space-y-4 border-border/15 p-6">
                    <Skeleton className="h-4 w-32 bg-foreground/10" />
                    <Skeleton className="h-8 w-64 max-w-full bg-primary/20" />
                    <Skeleton className="h-4 w-96 max-w-full bg-foreground/10" />
                </PosterPanel>
                <div className="grid gap-5 lg:grid-cols-2">
                    {["one", "two"].map((key) => (
                        <PosterPanel className="space-y-4 border-border/15 p-6" key={key}>
                            <Skeleton className="h-5 w-40 bg-foreground/10" />
                            <Skeleton className="h-4 w-full bg-foreground/10" />
                            <Skeleton className="h-4 w-3/4 bg-foreground/10" />
                            <Skeleton className="h-10 w-32 bg-primary/20" />
                        </PosterPanel>
                    ))}
                </div>
                <PosterPanel className="space-y-3 border-border/15 p-6">
                    <Skeleton className="h-5 w-36 bg-foreground/10" />
                    {["one", "two", "three"].map((key) => (
                        <Skeleton className="h-12 w-full bg-foreground/10" key={key} />
                    ))}
                </PosterPanel>
            </div>
        </StatusRegion>
    );
}

export function DashboardCardGridSkeleton() {
    return (
        <StatusRegion label="Loading member cards">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {["one", "two", "three", "four"].map((key) => (
                    <article className="overflow-hidden border-2 border-border/15 bg-card" key={key}>
                        <Skeleton className="aspect-1600/960 w-full bg-primary/15" />
                        <div className="space-y-4 p-4">
                            <div className="space-y-2">
                                <Skeleton className="h-5 w-32 bg-foreground/10" />
                                <Skeleton className="h-4 w-24 bg-foreground/10" />
                                <Skeleton className="h-4 w-40 max-w-full bg-foreground/10" />
                            </div>
                            <div className="flex gap-2">
                                <Skeleton className="h-9 w-20 bg-foreground/10" />
                                <Skeleton className="h-9 w-20 bg-primary/20" />
                            </div>
                        </div>
                    </article>
                ))}
            </div>
        </StatusRegion>
    );
}

export function DashboardStatGridSkeleton({
    count = 12,
    className = "sm:grid-cols-2 lg:grid-cols-4",
}: {
    count?: number;
    className?: string;
}) {
    return (
        <StatusRegion label="Loading overview">
            <div className={`grid gap-4 ${className}`}>
                {Array.from({ length: count }, (_, index) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: static placeholder grid
                    <PosterPanel className="space-y-3 border-border/15 p-5" key={index}>
                        <Skeleton className="h-4 w-24 bg-foreground/10" />
                        <Skeleton className="h-8 w-20 bg-primary/20" />
                    </PosterPanel>
                ))}
            </div>
        </StatusRegion>
    );
}

export function PanelListSkeleton({
    showCreate = false,
    showExport = false,
}: {
    showCreate?: boolean;
    showExport?: boolean;
}) {
    return (
        <StatusRegion label="Loading list">
            <div className="space-y-4">
                {showCreate ? (
                    <div className="flex justify-end">
                        <Skeleton className="h-11 w-44 bg-foreground/10" />
                    </div>
                ) : null}

                <div className="flex flex-col gap-4 md:flex-row">
                    <section className="min-w-0 flex-1">
                        <Skeleton className="mb-2 h-4 w-20 bg-foreground/10" />
                        <Skeleton className="h-11 w-full bg-foreground/10" />
                    </section>
                    <section className="min-w-0 flex-1">
                        <Skeleton className="mb-2 h-4 w-16 bg-foreground/10" />
                        <Skeleton className="h-11 w-full bg-foreground/10" />
                    </section>
                </div>

                {showExport ? (
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
                        <Skeleton className="h-4 w-56 bg-foreground/10 sm:mr-auto" />
                        <Skeleton className="h-11 w-full bg-foreground/10 sm:w-36" />
                    </div>
                ) : null}

                <ul className="space-y-2 md:hidden">
                    {["one", "two", "three"].map((key) => (
                        <li className="border-2 border-border/15 bg-card p-3" key={key}>
                            <div className="flex items-start justify-between gap-2">
                                <div className="space-y-2">
                                    <Skeleton className="h-5 w-36 bg-foreground/10" />
                                    <Skeleton className="h-3 w-28 bg-foreground/10" />
                                </div>
                                <Skeleton className="h-6 w-16 bg-foreground/10" />
                            </div>
                            <Skeleton className="mt-3 h-3 w-44 bg-foreground/10" />
                            <div className="mt-3 flex gap-2">
                                <Skeleton className="h-9 w-20 bg-foreground/10" />
                                <Skeleton className="h-9 w-20 bg-foreground/10" />
                            </div>
                        </li>
                    ))}
                </ul>

                <div className="hidden border-2 border-border/15 bg-card md:block">
                    <div className="border-b-2 border-border/15 px-4 py-3">
                        <div className="grid grid-cols-7 gap-4">
                            {["one", "two", "three", "four", "five", "six", "seven"].map((key) => (
                                <Skeleton className="h-4 w-full bg-foreground/10" key={key} />
                            ))}
                        </div>
                    </div>
                    {["one", "two", "three", "four", "five"].map((key) => (
                        <div className="border-b-2 border-border/10 px-4 py-4 last:border-b-0" key={key}>
                            <div className="grid grid-cols-7 gap-4">
                                {["a", "b", "c", "d", "e", "f", "g"].map((col) => (
                                    <Skeleton className="h-4 w-full bg-foreground/10" key={col} />
                                ))}
                            </div>
                        </div>
                    ))}
                </div>

                <div className="flex items-center justify-between gap-3">
                    <Skeleton className="h-4 w-40 bg-foreground/10" />
                    <Skeleton className="h-9 w-40 bg-foreground/10" />
                </div>
            </div>
        </StatusRegion>
    );
}

export function PanelDetailSkeleton() {
    return (
        <StatusRegion label="Loading details">
            <div className="space-y-8">
                <div className="flex items-start gap-3 sm:items-center sm:gap-4">
                    <Skeleton className="h-9 w-20 bg-foreground/10" />
                    <div className="min-w-0 space-y-2">
                        <Skeleton className="h-8 w-64 max-w-full bg-primary/20" />
                        <div className="flex gap-2">
                            <Skeleton className="h-6 w-20 bg-foreground/10" />
                            <Skeleton className="h-5 w-32 bg-foreground/10" />
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-x-4 gap-y-3 border-2 border-border/15 bg-card p-4 sm:grid-cols-3">
                    {["one", "two", "three", "four", "five", "six"].map((key) => (
                        <div className="space-y-2" key={key}>
                            <Skeleton className="h-3 w-20 bg-foreground/10" />
                            <Skeleton className="h-5 w-28 max-w-full bg-foreground/10" />
                        </div>
                    ))}
                </div>

                <div className="space-y-2">
                    <div className="flex justify-between">
                        <Skeleton className="h-4 w-32 bg-foreground/10" />
                        <Skeleton className="h-4 w-24 bg-foreground/10" />
                    </div>
                    <ul className="divide-y-2 divide-border/15 border-2 border-border bg-card md:hidden">
                        {["one", "two", "three"].map((key) => (
                            <li className="space-y-2 p-3" key={key}>
                                <div className="flex justify-between gap-2">
                                    <Skeleton className="h-5 w-32 bg-foreground/10" />
                                    <Skeleton className="h-6 w-16 bg-foreground/10" />
                                </div>
                                <Skeleton className="h-3 w-48 bg-foreground/10" />
                            </li>
                        ))}
                    </ul>
                    <div className="hidden border-2 border-border/15 bg-card md:block">
                        <div className="border-b-2 border-border/15 px-4 py-3">
                            <div className="grid grid-cols-4 gap-4">
                                {["one", "two", "three", "four"].map((key) => (
                                    <Skeleton className="h-4 w-full bg-foreground/10" key={key} />
                                ))}
                            </div>
                        </div>
                        {["one", "two", "three"].map((key) => (
                            <div className="border-b-2 border-border/10 px-4 py-4 last:border-b-0" key={key}>
                                <div className="grid grid-cols-4 gap-4">
                                    {["a", "b", "c", "d"].map((col) => (
                                        <Skeleton className="h-4 w-full bg-foreground/10" key={col} />
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="space-y-2">
                    <Skeleton className="h-4 w-24 bg-foreground/10" />
                    <div className="space-y-3 border-2 border-border/15 bg-card p-4">
                        <Skeleton className="h-6 w-48 bg-foreground/10" />
                        <Skeleton className="h-4 w-full bg-foreground/10" />
                        <Skeleton className="h-4 w-5/6 bg-foreground/10" />
                    </div>
                </div>
            </div>
        </StatusRegion>
    );
}
