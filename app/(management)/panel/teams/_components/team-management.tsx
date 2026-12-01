"use client";

import { cn } from "cn";
import { format } from "date-fns";
import { Eye } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { PaginationFooter } from "@/components/pagination-footer";
import { TeamLogo } from "@/components/team-logo";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { PaginationMeta } from "@/lib/contracts/common";
import type { EducationProgram } from "@/lib/contracts/registration";
import type { TeamListItem, TeamProgramCounts, TeamStatusCounts } from "@/lib/contracts/teams";
import { formatProgram } from "@/lib/util";
import { TeamActions } from "./team-actions";

type Props = {
    items: TeamListItem[];
    meta: PaginationMeta;
    status?: "ACTIVE" | "BANNED" | "ARCHIVED";
};

const filters = ["ALL", "ACTIVE", "BANNED", "ARCHIVED"] as const;
type StatusFilter = "ALL" | "ACTIVE" | "BANNED";
type ProgramFilter = "ALL" | EducationProgram;
type FilterOption<T extends string> = { value: T; label: string };

type Props = {
    items: TeamListItem[];
    meta: PaginationMeta;
    status?: "ACTIVE" | "BANNED";
    program?: EducationProgram;
    counts: TeamProgramCounts;
    statusCounts: TeamStatusCounts;
};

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

    const programOptions: FilterOption<ProgramFilter>[] = [
        { value: "ALL", label: `All teams (${counts.total})` },
        { value: "THAI_PROGRAM", label: `Thai program (${counts.thaiProgram})` },
        { value: "INTERNATIONAL_PROGRAM", label: `International program (${counts.internationalProgram})` },
    ];
    const statusOptions: FilterOption<StatusFilter>[] = [
        { value: "ALL", label: `All (${statusCounts.all})` },
        { value: "ACTIVE", label: `Active (${statusCounts.active})` },
        { value: "BANNED", label: `Banned (${statusCounts.banned})` },
    ];

    return (
        <>
            <div className={cn("flex flex-col gap-3 md:flex-row", isNavigating && "opacity-60")}>
                <section className="min-w-0 flex-1">
                    <Label
                        htmlFor="program-filter"
                        className="mb-2 block font-display text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                    >
                        Program
                    </Label>
                    <Select
                        value={programFilter}
                        items={programOptions}
                        onValueChange={(value) => {
                            if (value === "ALL" || value === "THAI_PROGRAM" || value === "INTERNATIONAL_PROGRAM") {
                                setFilters({ program: value });
                            }
                        }}
                    >
                        <SelectTrigger id="program-filter" className="w-full" disabled={isNavigating}>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent align="start" alignItemWithTrigger={false}>
                            <SelectGroup>
                                {programOptions.map((option) => (
                                    <SelectItem key={option.value} value={option.value}>
                                        {option.label}
                                    </SelectItem>
                                ))}
                            </SelectGroup>
                        </SelectContent>
                    </Select>
                </section>

                <section className="min-w-0 flex-1">
                    <Label
                        htmlFor="status-filter"
                        className="mb-2 block font-display text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                    >
                        Status
                    </Label>
                    <Select
                        value={statusFilter}
                        items={statusOptions}
                        onValueChange={(value) => {
                            if (value === "ALL" || value === "ACTIVE" || value === "BANNED") {
                                setFilters({ status: value });
                            }
                        }}
                    >
                        <SelectTrigger id="status-filter" className="w-full" disabled={isNavigating}>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent align="start" alignItemWithTrigger={false}>
                            <SelectGroup>
                                {statusOptions.map((option) => (
                                    <SelectItem key={option.value} value={option.value}>
                                        {option.label}
                                    </SelectItem>
                                ))}
                            </SelectGroup>
                        </SelectContent>
                    </Select>
                </section>
            </div>

            <ul className="mt-4 space-y-2 md:hidden">
                {items.length === 0 ? (
                    <li className="border-2 border-border bg-card py-10 text-center text-sm text-muted-foreground">
                        No teams found.
                    </li>
                ) : (
                    items.map((team) => (
                        <li key={team.id} className="border-2 border-border bg-card p-3">
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex min-w-0 items-center gap-3">
                                    <TeamLogo imageUrl={team.imageUrl} name={team.displayName} />
                                    <div className="min-w-0">
                                        <p className="truncate font-medium">{team.displayName}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {formatProgram(team.program)} · {team.memberCount} members
                                        </p>
                                    </div>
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
                                        <div className="flex items-center gap-3">
                                            <TeamLogo imageUrl={team.imageUrl} name={team.displayName} />
                                            <div className="min-w-0">
                                                <div className="font-medium">{team.displayName}</div>
                                                <div className="text-xs text-muted-foreground">{team.loginName}</div>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell>{formatProgram(team.program)}</TableCell>
                                    <TableCell>{team.memberCount}</TableCell>
                                    <TableCell>{team.submissionCount}</TableCell>
                                    <TableCell>
                                        {item.archivedAt ? (
                                            <Badge variant="secondary">Archived</Badge>
                                        ) : item.banned ? (
                                            <Badge variant="destructive">Banned</Badge>
                                        ) : (
                                            <Badge variant="outline">Active</Badge>
                                        )}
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
