"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { cn } from "cn";
import { format } from "date-fns";
import { Eye, FileSpreadsheet } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { approveRegistrationRequest, rejectRegistrationRequest } from "@/actions/management/registrations";
import type { ProgramSlot } from "@/app/(public)/register/_components/types";
import { PaginationFooter } from "@/components/pagination-footer";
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
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
type StatusFilter = "ALL" | RegistrationStatus;
type ProgramFilter = "ALL" | EducationProgram;
type FilterOption<T extends string> = { value: T; label: string };

type Props = {
    items: RegistrationListItem[];
    meta: PaginationMeta;
    status?: RegistrationStatus;
    program?: EducationProgram;
    counts: RegistrationProgramCounts;
    statusCounts: RegistrationStatusCounts;
    creationConfig: {
        minTeamSize: number;
        maxTeamSize: number;
        programSlots: ProgramSlot[];
    } | null;
};

const statusFilters: { value: StatusFilter; label: string }[] = [
    { value: "ALL", label: "All" },
    { value: "PENDING", label: "Pending" },
    { value: "APPROVED", label: "Approved" },
    { value: "REJECTED", label: "Rejected" },
    { value: "WITHDRAWN", label: "Withdrawn" },
];

export function RegistrationManagement({ items, meta, status, program, counts, statusCounts, creationConfig }: Props) {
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

    const openReject = (item: RegistrationListItem) => {
        rejectForm.reset({ registrationId: item.id, reason: "" });
        setRejectItem(item);
    };

    const statusCountFor = {
        ALL: statusCounts.all,
        PENDING: statusCounts.pending,
        APPROVED: statusCounts.approved,
        REJECTED: statusCounts.rejected,
        WITHDRAWN: statusCounts.withdrawn,
    } as const;

    const programOptions: FilterOption<ProgramFilter>[] = [
        { value: "ALL", label: `All teams (${counts.total})` },
        { value: "THAI_PROGRAM", label: `Thai program (${counts.thaiProgram})` },
        { value: "INTERNATIONAL_PROGRAM", label: `International program (${counts.internationalProgram})` },
    ];
    const statusOptions: FilterOption<StatusFilter>[] = statusFilters.map((s) => ({
        value: s.value,
        label: `${s.label} (${statusCountFor[s.value]})`,
    }));

    const exportParams = new URLSearchParams();
    if (statusFilter !== "ALL") exportParams.set("status", statusFilter);
    if (programFilter !== "ALL") exportParams.set("program", programFilter);
    const exportQuery = exportParams.toString();
    const exportHref =
        meta.total > 0 ? `/panel/registrations/export${exportQuery ? `?${exportQuery}` : ""}` : undefined;

    return (
        <>
            <div className="flex justify-end">
                <CreateRegistrationDialog creationConfig={creationConfig} />
            </div>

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
                            if (
                                value === "ALL" ||
                                value === "PENDING" ||
                                value === "APPROVED" ||
                                value === "REJECTED" ||
                                value === "WITHDRAWN"
                            ) {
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
