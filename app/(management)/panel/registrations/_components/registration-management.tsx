"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { cn } from "cn";
import { format } from "date-fns";
import { Eye, FileSpreadsheet, ListFilter } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { approveRegistrationRequest, rejectRegistrationRequest } from "@/actions/management/registrations";
import type { ProgramSlot } from "@/app/(public)/register/_components/types";
import { PaginationFooter } from "@/components/pagination-footer";
import { PanelFilterOption } from "@/components/panel-filter-option";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import type { PaginationMeta } from "@/lib/contracts/common";
import {
    type EducationProgram,
    type RegistrationListItem,
    type RegistrationProgramCounts,
    type RegistrationStatusCounts,
    type RejectRegistrationInput,
    rejectRegistrationSchema,
} from "@/lib/contracts/registration";
import { formatProgram } from "@/lib/util";
import { applyActionFieldErrors } from "@/lib/validation/react-hook-form";
import { CreateRegistrationDialog } from "./create-registration-dialog";

type RegistrationStatus = "PENDING" | "APPROVED" | "REJECTED" | "WITHDRAWN";

type RegistrationFilter = "ALL" | RegistrationStatus;
type Props = {
    items: RegistrationListItem[];
    meta: PaginationMeta;
    status?: RegistrationStatus;
    creationConfig: {
        minTeamSize: number;
        maxTeamSize: number;
        programSlots: ProgramSlot[];
    } | null;
};

const statusFilters = ["ALL", "PENDING", "APPROVED", "REJECTED", "WITHDRAWN"] as const;

export function RegistrationManagement({ items, meta, status, creationConfig }: Props) {
    const router = useRouter();
    const [statusFilter, setStatusFilter] = useState<RegistrationFilter>(status ?? "ALL");
type StatusFilter = "ALL" | "PENDING" | "APPROVED" | "REJECTED";
type ProgramFilter = "ALL" | EducationProgram;

type Props = {
    items: RegistrationListItem[];
    meta: PaginationMeta;
    status?: "PENDING" | "APPROVED" | "REJECTED";
    program?: EducationProgram;
    counts: RegistrationProgramCounts;
    statusCounts: RegistrationStatusCounts;
};

const statusFilters: { value: StatusFilter; label: string }[] = [
    { value: "ALL", label: "All" },
    { value: "PENDING", label: "Pending" },
    { value: "APPROVED", label: "Approved" },
    { value: "REJECTED", label: "Rejected" },
];

const programTabs = [
    { value: "ALL", label: "All teams", short: "All" },
    { value: "THAI_PROGRAM", label: "Thai program", short: "Thai" },
    { value: "INTERNATIONAL_PROGRAM", label: "International program", short: "Intl" },
] as const;

export function RegistrationManagement({ items, meta, status, program, counts, statusCounts }: Props) {
    const router = useRouter();
    const [rejectItem, setRejectItem] = useState<RegistrationListItem | null>(null);
    const [approveItem, setApproveItem] = useState<RegistrationListItem | null>(null);
    const [isPending, startTransition] = useTransition();
    const [isNavigating, startNavigation] = useTransition();

    const statusFilter: StatusFilter = status ?? "ALL";
    const programFilter: ProgramFilter = program ?? "ALL";

    const rejectForm = useForm<RejectRegistrationInput>({
        resolver: zodResolver(rejectRegistrationSchema),
        defaultValues: { registrationId: "", reason: "" },
    });

    const setFilters = (next: { status?: StatusFilter; program?: ProgramFilter }) => {
        const s = next.status ?? statusFilter;
        const p = next.program ?? programFilter;
        const params = new URLSearchParams();
        if (s !== "ALL") params.set("status", s);
        if (p !== "ALL") params.set("program", p);
        params.set("page", "1");
        startNavigation(() => router.replace(`/panel/registrations?${params.toString()}`, { scroll: false }));
    };

    const onApprove = (id: string) => {
        startTransition(async () => {
            const result = await approveRegistrationRequest({ registrationId: id });
            if (!result.ok) {
                toast.error(result.error.message);
                return;
            }
            toast.success("Registration approved. Password setup link sent to leader");
            setApproveItem(null);
            router.refresh();
        });
    };

    const onReject = async (values: RejectRegistrationInput) => {
        startTransition(async () => {
            const result = await rejectRegistrationRequest(values);
            if (!result.ok) {
                applyActionFieldErrors(result.error.fieldErrors, rejectForm.setError);
                toast.error(result.error.message);
                return;
            }
            toast.success("Registration rejected");
            setRejectItem(null);
            rejectForm.reset();
            router.refresh();
        });
    };

    const handleFilterChange = (nextStatus: RegistrationFilter) => {
        setStatusFilter(nextStatus);

        const params = new URLSearchParams();
        if (nextStatus !== "ALL") params.set("status", nextStatus);
        params.set("page", "1");

        router.push(`/panel/registrations?${params.toString()}`);
    const openReject = (item: RegistrationListItem) => {
        rejectForm.reset({ registrationId: item.id, reason: "" });
        setRejectItem(item);
    };

    const programCountFor = {
        ALL: counts.total,
        THAI_PROGRAM: counts.thaiProgram,
        INTERNATIONAL_PROGRAM: counts.internationalProgram,
    } as const;

    const statusCountFor = {
        ALL: statusCounts.all,
        PENDING: statusCounts.pending,
        APPROVED: statusCounts.approved,
        REJECTED: statusCounts.rejected,
    } as const;

    const exportParams = new URLSearchParams();
    if (statusFilter !== "ALL") exportParams.set("status", statusFilter);
    if (programFilter !== "ALL") exportParams.set("program", programFilter);
    const exportQuery = exportParams.toString();
    const exportHref =
        meta.total > 0 ? `/panel/registrations/export${exportQuery ? `?${exportQuery}` : ""}` : undefined;

    return (
        <>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    {statusFilters.map((s) => (
                        <Button
                            key={s}
                            variant={statusFilter === s ? "default" : "outline"}
                            size="sm"
                            className={
                                statusFilter === s
                                    ? "border-2 border-border bg-foreground font-display text-xs font-semibold text-background hover:bg-foreground"
                                    : "border-2 border-border/20 font-display text-xs font-semibold text-foreground hover:bg-accent hover:text-accent-foreground"
                            }
                            onClick={() => handleFilterChange(s)}
                        >
                            {s.charAt(0) + s.slice(1).toLowerCase()}
                        </Button>
                    ))}
                </div>

                <CreateRegistrationDialog creationConfig={creationConfig} />
            <div className="flex flex-col gap-4 md:flex-row">
                <section aria-labelledby="program-filter-label" className="min-w-0 flex-1">
                    <div className="mb-2 flex items-center gap-1.5 text-muted-foreground">
                        <ListFilter className="size-3.5" aria-hidden />
                        <h2
                            id="program-filter-label"
                            className="font-display text-xs font-semibold tracking-wide uppercase"
                        >
                            Program
                        </h2>
                    </div>

                    <div
                        role="radiogroup"
                        aria-labelledby="program-filter-label"
                        className={cn("grid grid-cols-3 gap-2", isNavigating && "pointer-events-none opacity-60")}
                    >
                        {programTabs.map((tab) => (
                            <PanelFilterOption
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

                <section aria-labelledby="status-filter-label" className="min-w-0 flex-1">
                    <h2
                        id="status-filter-label"
                        className="mb-2 font-display text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                    >
                        Status
                    </h2>
                    <div className="overflow-x-auto scrollbar-none">
                        <div
                            role="radiogroup"
                            aria-labelledby="status-filter-label"
                            className={cn(
                                "flex w-max gap-2 sm:w-auto sm:flex-wrap",
                                isNavigating && "pointer-events-none opacity-60",
                            )}
                        >
                            {statusFilters.map((s) => (
                                <PanelFilterOption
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
                        No registrations found.
                    </li>
                ) : (
                    items.map((item) => (
                        <li key={item.id} className="border-2 border-border bg-card p-3">
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <p className="truncate font-medium">{item.teamName}</p>
                                    <p className="text-xs text-muted-foreground">
                                        {formatProgram(item.program)} · {item.memberCount} members
                                    </p>
                                </div>
                                <StatusBadge status={item.status} />
                            </div>
                            <p className="mt-2 truncate text-xs text-muted-foreground">
                                {item.leaderName || "Not set"} ·{" "}
                                {item.submittedAt ? format(new Date(item.submittedAt), "MMM d, yyyy") : "Not submitted"}
                            </p>
                            <div
                                className={cn(
                                    "mt-3 grid gap-2",
                                    item.status === "PENDING" ? "grid-cols-3" : "grid-cols-1",
                                )}
                            >
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="text-xs"
                                    onClick={() => router.push(`/panel/registrations/${item.id}`)}
                                >
                                    <Eye className="size-4" />
                                    View
                                </Button>
                                {item.status === "PENDING" && (
                                    <>
                                        <Button
                                            size="sm"
                                            className="text-xs"
                                            onClick={() => setApproveItem(item)}
                                            disabled={isPending}
                                        >
                                            Approve
                                        </Button>
                                        <Button
                                            variant="destructive"
                                            size="sm"
                                            className="text-xs"
                                            onClick={() => openReject(item)}
                                            disabled={isPending}
                                        >
                                            Reject
                                        </Button>
                                    </>
                                )}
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
                            <TableHead>Leader</TableHead>
                            <TableHead>Members</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Submitted</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {items.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                                    No registrations found.
                                </TableCell>
                            </TableRow>
                        ) : (
                            items.map((item) => (
                                <TableRow className="hover:bg-accent/20" key={item.id}>
                                    <TableCell className="font-medium">{item.teamName}</TableCell>
                                    <TableCell>{formatProgram(item.program)}</TableCell>
                                    <TableCell>{item.leaderName || "Not set"}</TableCell>
                                    <TableCell>{item.memberCount}</TableCell>
                                    <TableCell>
                                        <StatusBadge status={item.status} />
                                    </TableCell>
                                    <TableCell>
                                        {item.submittedAt
                                            ? format(new Date(item.submittedAt), "MMM d, yyyy")
                                            : "Not submitted"}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex justify-end gap-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="text-xs"
                                                onClick={() => router.push(`/panel/registrations/${item.id}`)}
                                            >
                                                <Eye className="size-4" />
                                                View
                                            </Button>
                                            {item.status === "PENDING" && (
                                                <>
                                                    <Button
                                                        variant="default"
                                                        size="sm"
                                                        className="text-xs"
                                                        onClick={() => setApproveItem(item)}
                                                        disabled={isPending}
                                                    >
                                                        Approve
                                                    </Button>
                                                    <Button
                                                        variant="destructive"
                                                        size="sm"
                                                        className="text-xs"
                                                        onClick={() => openReject(item)}
                                                        disabled={isPending}
                                                    >
                                                        Reject
                                                    </Button>
                                                </>
                                            )}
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
                    return `/panel/registrations?${params.toString()}`;
                }}
            />

            <Dialog open={!!approveItem} onOpenChange={(open) => !open && setApproveItem(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="font-display">Approve registration</DialogTitle>
                        <DialogDescription>
                            Approving &quot;{approveItem?.teamName}&quot;. This provisions the team account and sends a
                            password setup link to the leader.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="mt-4 flex-col-reverse border-t-2 border-border/15 pt-4 sm:flex-row">
                        <Button
                            variant="outline"
                            type="button"
                            onClick={() => setApproveItem(null)}
                            disabled={isPending}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            disabled={isPending}
                            onClick={() => {
                                if (approveItem) onApprove(approveItem.id);
                            }}
                        >
                            {isPending ? "Approving..." : "Approve registration"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog
                open={!!rejectItem}
                onOpenChange={(open) => {
                    if (!open && isPending) return;
                    if (!open) setRejectItem(null);
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="font-display">Reject registration</DialogTitle>
                        <DialogDescription>
                            Rejecting &quot;{rejectItem?.teamName}&quot;. This action sends a rejection email to the
                            team leader.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={rejectForm.handleSubmit(onReject)}>
                        <FieldGroup>
                            <input type="hidden" {...rejectForm.register("registrationId")} />
                            <Controller
                                name="reason"
                                control={rejectForm.control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel htmlFor={field.name}>Reason</FieldLabel>
                                        <Textarea
                                            {...field}
                                            id={field.name}
                                            aria-invalid={fieldState.invalid}
                                            placeholder="Explain why this registration was rejected..."
                                        />
                                        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                    </Field>
                                )}
                            />
                        </FieldGroup>
                        <DialogFooter className="mt-4 flex-col-reverse border-t-2 border-border/15 pt-4 sm:flex-row">
                            <Button
                                variant="outline"
                                type="button"
                                onClick={() => setRejectItem(null)}
                                disabled={isPending}
                            >
                                Cancel
                            </Button>
                            <Button
                                variant="destructive"
                                type="submit"
                                disabled={isPending}
                                className="border-2 border-destructive/40 font-display text-sm font-semibold"
                            >
                                {isPending ? "Rejecting..." : "Reject registration"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

function StatusBadge({ status }: { status: string }) {
    switch (status) {
        case "PENDING":
            return <Badge variant="accent">Pending</Badge>;
        case "APPROVED":
            return <Badge variant="outline">Approved</Badge>;
        case "REJECTED":
            return <Badge variant="destructive">Rejected</Badge>;
        case "WITHDRAWN":
            return (
                <Badge variant="secondary" className="border-border/15">
                    Withdrawn
                </Badge>
            );
        default:
            return (
                <Badge variant="secondary" className="border-border/15">
                    {status}
                </Badge>
            );
    }
}
