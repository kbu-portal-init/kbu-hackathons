"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
    archiveWinner,
    createWinner,
    deleteWinner,
    publishWinner,
    publishWinnerToHome,
    unarchiveWinner,
    unpublishWinnerFromHome,
    updateWinner,
} from "@/actions/management/winners";
import { PaginationFooter } from "@/components/pagination-footer";
import { Button } from "@/components/ui/button";
import type { PaginationMeta } from "@/lib/contracts/common";
import {
    type CreateWinnerFormInput,
    type CreateWinnerInput,
    CreateWinnerInputSchema,
    type UpdateWinnerInput,
    updateWinnerSchema,
    type WinnerDTO,
    type WinnerSubmissionOptionDTO,
} from "@/lib/contracts/winners";
import { handleActionError } from "@/lib/utils/action-error";
import { WinnerFormDialog } from "./winner-form-dialog";
import { WinnerTable } from "./winner-table";

type Props = {
    items: WinnerDTO[];
    meta: PaginationMeta;
    submissions: WinnerSubmissionOptionDTO[];
    initialStatus?: string;
};
const statusFilters = ["ALL", "DRAFT", "PUBLISHED", "ARCHIVED"] as const;
type StatusFilter = (typeof statusFilters)[number];
const statusLabels: Record<StatusFilter, string> = {
    ALL: "All",
    DRAFT: "Draft",
    PUBLISHED: "Stage ready",
    ARCHIVED: "Archived",
};

function normalizeStatusFilter(value: string | undefined): StatusFilter {
    return statusFilters.includes(value as StatusFilter) ? (value as StatusFilter) : "ALL";
}

export function WinnerManagement({ items, meta, submissions, initialStatus }: Props) {
    const router = useRouter();
    const [filter, setFilter] = useState<StatusFilter>(() => normalizeStatusFilter(initialStatus));
    const [isPending, startTransition] = useTransition();
    const [createOpen, setCreateOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const createForm = useForm<CreateWinnerFormInput, unknown, CreateWinnerInput>({
        resolver: zodResolver(CreateWinnerInputSchema) as never,
        defaultValues: { placement: "WINNER", submissionId: "", summary: "", imageUrl: "" },
    });
    const editForm = useForm<UpdateWinnerInput>({
        resolver: zodResolver(updateWinnerSchema),
        defaultValues: { winnerId: "", placement: "WINNER", submissionId: "", summary: "", imageUrl: "" },
    });

    useEffect(() => {
        setFilter(normalizeStatusFilter(initialStatus));
    }, [initialStatus]);

    const changeFilter = (next: StatusFilter) => {
        setFilter(next);
        const params = new URLSearchParams({ page: "1", pageSize: String(meta.pageSize) });
        if (next !== "ALL") params.set("status", next);
        router.push(`/panel/winners?${params.toString()}`);
    };

    const run = (action: () => Promise<{ ok: boolean; error?: { message: string } }>, onSuccess?: () => void) => {
        startTransition(async () => {
            try {
                const result = await action();
                if (!result.ok) {
                    toast.error(result.error?.message ?? "Action failed");
                    return;
                }
                onSuccess?.();
                router.refresh();
            } catch (error) {
                handleActionError(error, "Winner action failed");
            }
        });
    };

    const onCreate = (values: CreateWinnerInput) =>
        run(
            () => createWinner(values),
            () => {
                toast.success("Winner created");
                createForm.reset();
                setCreateOpen(false);
            },
        );
    const onUpdate = (values: UpdateWinnerInput) =>
        run(
            () => updateWinner(values),
            () => {
                toast.success("Winner updated");
                editForm.reset();
                setEditOpen(false);
            },
        );
    const edit = (winner: WinnerDTO) => {
        editForm.reset({
            winnerId: winner.id,
            placement: winner.placement,
            submissionId: winner.submissionId,
            summary: winner.summary ?? "",
            imageUrl: winner.imageOverrideUrl ?? "",
        });
        setEditOpen(true);
    };
    const action = async (fn: typeof publishWinner, id: string, message: string): Promise<boolean> => {
        try {
            const result = await fn({ winnerId: id });
            if (!result.ok) {
                toast.error(result.error.message);
                return false;
            }
            toast.success(message);
            router.refresh();
            return true;
        } catch (error) {
            return handleActionError(error, "Winner action failed");
        }
    };

    const runAction = (fn: typeof publishWinner, id: string, message: string) =>
        new Promise<boolean>((resolve) => {
            startTransition(async () => {
                resolve(await action(fn, id, message));
            });
        });

    const pageHref = (page: number) => {
        const params = new URLSearchParams({ page: String(page), pageSize: String(meta.pageSize) });
        if (filter !== "ALL") params.set("status", filter);
        return `/panel/winners?${params.toString()}`;
    };

    return (
        <>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                    {statusFilters.map((status) => (
                        <Button
                            key={status}
                            variant={filter === status ? "default" : "outline"}
                            size="sm"
                            onClick={() => changeFilter(status)}
                        >
                            {statusLabels[status]}
                        </Button>
                    ))}
                </div>
                <Button variant="brand" onClick={() => setCreateOpen(true)} disabled={isPending}>
                    Create winner
                </Button>
            </div>
            <WinnerTable
                items={items}
                isPending={isPending}
                onEdit={edit}
                onPublish={(id) => {
                    void runAction(publishWinner, id, "Winner ready for reveal");
                }}
                onPublishToHome={(id) => runAction(publishWinnerToHome, id, "Winner published to homepage")}
                onUnpublishFromHome={(id) => runAction(unpublishWinnerFromHome, id, "Winner hidden from homepage")}
                onArchive={(id) => runAction(archiveWinner, id, "Winner archived")}
                onUnarchive={(id) => runAction(unarchiveWinner, id, "Winner ready for reveal")}
                onDelete={(id) => runAction(deleteWinner, id, "Winner deleted")}
            />
            <PaginationFooter
                page={meta.page}
                pageSize={meta.pageSize}
                total={meta.total}
                itemsShown={items.length}
                hasNextPage={meta.hasNextPage}
                getPageHref={pageHref}
            />
            <WinnerFormDialog
                open={createOpen}
                onOpenChange={setCreateOpen}
                form={createForm}
                submissions={submissions}
                title="Create winner"
                description="Link a submitted team project to this protected reveal and homepage result."
                submitLabel="Create winner"
                pendingLabel="Creating..."
                isPending={isPending}
                onSubmit={onCreate}
            />
            <WinnerFormDialog
                open={editOpen}
                onOpenChange={setEditOpen}
                form={editForm}
                submissions={submissions}
                title="Edit winner"
                description="Update the placement and project details."
                submitLabel="Save changes"
                pendingLabel="Saving..."
                isPending={isPending}
                onSubmit={onUpdate}
            />
        </>
    );
}
