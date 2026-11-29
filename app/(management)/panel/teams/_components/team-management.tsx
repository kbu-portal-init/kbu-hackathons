"use client";

import { cn } from "cn";
import { format } from "date-fns";
import { Check, Eye, ListFilter } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { PaginationFooter } from "@/components/pagination-footer";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { PaginationMeta } from "@/lib/contracts/common";
import type { EducationProgram } from "@/lib/contracts/registration";
import type { TeamListItem, TeamProgramCounts, TeamStatusCounts } from "@/lib/contracts/teams";
import { formatProgram } from "@/lib/util";
import { TeamActions } from "./team-actions";

type StatusFilter = "ALL" | "ACTIVE" | "BANNED";
type ProgramFilter = "ALL" | EducationProgram;

type Props = {
    items: TeamListItem[];
    meta: PaginationMeta;
    status?: "ACTIVE" | "BANNED";
    program?: EducationProgram;
    counts: TeamProgramCounts;
    statusCounts: TeamStatusCounts;
};

const statusFilters: { value: StatusFilter; label: string }[] = [
    { value: "ALL", label: "All" },
    { value: "ACTIVE", label: "Active" },
    { value: "BANNED", label: "Banned" },
];

const programTabs = [
    { value: "ALL", label: "All teams", short: "All" },
    { value: "THAI_PROGRAM", label: "Thai program", short: "Thai" },
    { value: "INTERNATIONAL_PROGRAM", label: "International program", short: "Intl" },
] as const;

function FilterOption({
    active,
    label,
    shortLabel,
    count,
    onClick,
}: {
    active: boolean;
    label: string;
    shortLabel: string;
    count: number;
    onClick: () => void;
}) {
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

export function TeamManagement({ items, meta, status, program, counts, statusCounts }: Props) {
    const router = useRouter();
    const [isNavigating, startNavigation] = useTransition();

    const statusFilter: StatusFilter = status ?? "ALL";
    const programFilter: ProgramFilter = program ?? "ALL";

    const setFilters = (next: { status?: StatusFilter; program?: ProgramFilter }) => {
        const s = next.status ?? statusFilter;
        const p = next.program ?? programFilter;
        const params = new URLSearchParams();
        if (s !== "ALL") params.set("status", s);
        if (p !== "ALL") params.set("program", p);
        params.set("page", "1");
        startNavigation(() => router.replace(`/panel/teams?${params.toString()}`, { scroll: false }));
    };

    const programCountFor = {
        ALL: counts.total,
        THAI_PROGRAM: counts.thaiProgram,
        INTERNATIONAL_PROGRAM: counts.internationalProgram,
    } as const;

    const statusCountFor = {
        ALL: statusCounts.all,
        ACTIVE: statusCounts.active,
        BANNED: statusCounts.banned,
    } as const;

    return (
        <>
            <section aria-labelledby="program-filter-label">
                <div className="mb-2 flex items-center gap-1.5 text-muted-foreground">
                    <ListFilter className="size-3.5" aria-hidden />
                    <h2
                        id="program-filter-label"
                        className="font-display text-xs font-semibold tracking-wide uppercase"
                    >
                        Filter by program
                    </h2>
                </div>
                <div
                    role="radiogroup"
                    aria-labelledby="program-filter-label"
                    className={cn("grid grid-cols-3 gap-2", isNavigating && "pointer-events-none opacity-60")}
                >
                    {programTabs.map((tab) => (
                        <FilterOption
                            key={tab.value}
                            active={programFilter === tab.value}
                            label={tab.label}
                            shortLabel={tab.short}
                            count={programCountFor[tab.value]}
                            onClick={() => setFilters({ program: tab.value })}
                        />
                    ))}
                </div>
            </section>

            <section aria-labelledby="status-filter-label" className="mt-4">
                <h2
                    id="status-filter-label"
                    className="mb-2 font-display text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                >
                    Status
                </h2>
                <div className="overflow-x-auto [scrollbar-width:none]">
                    <div
                        role="radiogroup"
                        aria-labelledby="status-filter-label"
                        className={cn(
                            "flex w-max gap-2 sm:w-auto sm:flex-wrap",
                            isNavigating && "pointer-events-none opacity-60",
                        )}
                    >
                        {statusFilters.map((s) => (
                            <FilterOption
                                key={s.value}
                                active={statusFilter === s.value}
                                label={s.label}
                                shortLabel={s.label}
                                count={statusCountFor[s.value]}
                                onClick={() => setFilters({ status: s.value })}
                            />
                        ))}
                    </div>
                </div>
            </section>

            <ul className="mt-4 space-y-2 md:hidden">
                {items.length === 0 ? (
                    <li className="border-2 border-border bg-card py-10 text-center text-sm text-muted-foreground">
                        No teams found.
                    </li>
                ) : (
                    items.map((team) => (
                        <li key={team.id} className="border-2 border-border bg-card p-3">
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <p className="truncate font-medium">{team.displayName}</p>
                                    <p className="text-xs text-muted-foreground">
                                        {formatProgram(team.program)} · {team.memberCount} members
                                    </p>
                                </div>
                                <TeamStatusBadge team={team} />
                            </div>
                            <p className="mt-2 truncate text-xs text-muted-foreground">
                                {team.loginName} · {team.submissionCount} submissions ·{" "}
                                {format(new Date(team.createdAt), "MMM d, yyyy")}
                            </p>
                            <div className="mt-3 flex flex-wrap gap-2">
                                <Link
                                    href={`/panel/teams/${team.id}`}
                                    className={buttonVariants({ variant: "outline", size: "sm", className: "text-xs" })}
                                >
                                    <Eye className="size-4" />
                                    View
                                </Link>
                                <TeamActions team={team} />
                            </div>
                        </li>
                    ))
                )}
            </ul>

            <div className="mt-4 hidden border-2 border-border bg-card md:block">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Team</TableHead>
                            <TableHead>Program</TableHead>
                            <TableHead>Members</TableHead>
                            <TableHead>Submissions</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Created</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {items.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                                    No teams found.
                                </TableCell>
                            </TableRow>
                        ) : (
                            items.map((team) => (
                                <TableRow className="hover:bg-accent/20" key={team.id}>
                                    <TableCell>
                                        <div className="font-medium">{team.displayName}</div>
                                        <div className="text-xs text-muted-foreground">{team.loginName}</div>
                                    </TableCell>
                                    <TableCell>{formatProgram(team.program)}</TableCell>
                                    <TableCell>{team.memberCount}</TableCell>
                                    <TableCell>{team.submissionCount}</TableCell>
                                    <TableCell>
                                        <TeamStatusBadge team={team} />
                                    </TableCell>
                                    <TableCell>{format(new Date(team.createdAt), "MMM d, yyyy")}</TableCell>
                                    <TableCell>
                                        <div className="flex justify-end gap-2">
                                            <Link
                                                href={`/panel/teams/${team.id}`}
                                                className={buttonVariants({
                                                    variant: "outline",
                                                    size: "sm",
                                                    className: "text-xs",
                                                })}
                                            >
                                                <Eye className="size-4" />
                                                View
                                            </Link>
                                            <TeamActions team={team} />
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            <PaginationFooter
                page={meta.page}
                pageSize={meta.pageSize}
                total={meta.total}
                itemsShown={items.length}
                hasNextPage={meta.hasNextPage}
                getPageHref={(page) => {
                    const params = new URLSearchParams({
                        page: String(page),
                        pageSize: String(meta.pageSize),
                    });
                    if (status) params.set("status", status);
                    if (program) params.set("program", program);
                    return `/panel/teams?${params.toString()}`;
                }}
            />
        </>
    );
}

function TeamStatusBadge({ team }: { team: TeamListItem }) {
    if (team.banned) return <Badge variant="destructive">Banned</Badge>;
    return <Badge variant="outline">Active</Badge>;
}
