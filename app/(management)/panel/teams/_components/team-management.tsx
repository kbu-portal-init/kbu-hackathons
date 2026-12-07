"use client";

import { Eye, FileSpreadsheet } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { PaginationFooter } from "@/components/pagination-footer";
import { TeamLogo } from "@/components/team-logo";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { PaginationMeta } from "@/lib/contracts/common";
import type { EducationProgram } from "@/lib/contracts/registration";
import type { TeamListItem, TeamProgramCounts, TeamStatusCounts } from "@/lib/contracts/teams";
import { formatProgram } from "@/lib/util";
import { formatDateForDisplay } from "@/lib/utils/date-format";
import { TeamActions } from "./team-actions";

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

    const exportParams = new URLSearchParams();
    if (statusFilter !== "ALL") exportParams.set("status", statusFilter);
    if (programFilter !== "ALL") exportParams.set("program", programFilter);
    const exportQuery = exportParams.toString();
    const exportHref = meta.total > 0 ? `/panel/teams/export${exportQuery ? `?${exportQuery}` : ""}` : undefined;

    return (
        <>
            <div className="flex flex-col gap-4 md:flex-row">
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

            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
                <p className="text-xs text-muted-foreground sm:mr-auto">
                    Exports all {meta.total} filtered results to Excel.
                </p>
                {exportHref ? (
                    <Button
                        variant="outline"
                        className="min-h-11 w-full sm:w-auto"
                        nativeButton={false}
                        render={
                            <a href={exportHref} download>
                                <FileSpreadsheet className="size-4" />
                                Export Excel
                            </a>
                        }
                    />
                ) : (
                    <Button variant="outline" className="min-h-11 w-full sm:w-auto" disabled aria-disabled>
                        <FileSpreadsheet className="size-4" />
                        Export Excel
                    </Button>
                )}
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
                                {formatDateForDisplay(team.createdAt)}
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
                                        <TeamStatusBadge team={team} />
                                    </TableCell>
                                    <TableCell>{formatDateForDisplay(team.createdAt)}</TableCell>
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
    if (team.archivedAt) return <Badge variant="secondary">Archived</Badge>;
    if (team.banned) return <Badge variant="destructive">Banned</Badge>;
    return <Badge variant="outline">Active</Badge>;
}
