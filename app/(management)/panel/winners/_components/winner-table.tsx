"use client";

import Image from "next/image";
import { ConfirmActionAlertDialog } from "@/components/confirm-action-alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { WinnerDTO, WinnerPlacement } from "@/lib/contracts/winners";
import { formatDateForDisplay } from "@/lib/utils/date-format";

type Props = {
    items: WinnerDTO[];
    isPending: boolean;
    onEdit: (winner: WinnerDTO) => void;
    onPublish: (id: string) => void;
    onArchive: (id: string) => Promise<boolean>;
    onDelete: (id: string) => Promise<boolean>;
};
const placementLabels: Record<WinnerPlacement, string> = {
    FIRST_RUNNER_UP: "1st Runner-Up",
    WINNER: "Winner",
    SECOND_RUNNER_UP: "2nd Runner-Up",
};

export function WinnerTable({ items, isPending, onEdit, onPublish, onArchive, onDelete }: Props) {
    return (
        <div className="border-2 border-border bg-card">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Placement</TableHead>
                        <TableHead>Team / project</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Published</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {items.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                                No winners found.
                            </TableCell>
                        </TableRow>
                    ) : (
                        items.map((item) => (
                            <TableRow key={item.id} className="hover:bg-accent/20">
                                <TableCell>
                                    <Badge variant={item.placement === "WINNER" ? "default" : "accent"}>
                                        {placementLabels[item.placement]}
                                    </Badge>
                                </TableCell>
                                <TableCell>
                                    <div className="flex items-center gap-3">
                                        <div className="relative size-12 overflow-hidden border-2 border-border bg-muted">
                                            <Image
                                                src={item.imageUrl ?? "/images/kbu.webp"}
                                                alt=""
                                                fill
                                                className="object-cover"
                                                sizes="48px"
                                            />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="truncate font-medium">{item.teamName}</p>
                                            <p className="truncate text-sm text-muted-foreground">{item.projectName}</p>
                                        </div>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <Badge variant="outline">
                                        {item.status.charAt(0) + item.status.slice(1).toLowerCase()}
                                    </Badge>
                                </TableCell>
                                <TableCell>
                                    {item.publishedAt ? formatDateForDisplay(item.publishedAt) : "Not published"}
                                </TableCell>
                                <TableCell>
                                    <div className="flex justify-end gap-2">
                                        {item.status === "DRAFT" && (
                                            <>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => onEdit(item)}
                                                    disabled={isPending}
                                                >
                                                    Edit
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    onClick={() => onPublish(item.id)}
                                                    disabled={isPending}
                                                >
                                                    Publish
                                                </Button>
                                                <ConfirmActionAlertDialog
                                                    trigger={
                                                        <Button variant="destructive" size="sm" disabled={isPending}>
                                                            Delete
                                                        </Button>
                                                    }
                                                    title="Delete winner?"
                                                    description="This draft winner will be permanently deleted."
                                                    confirmLabel="Delete"
                                                    pendingLabel="Deleting..."
                                                    destructive
                                                    onConfirm={() => onDelete(item.id)}
                                                />
                                            </>
                                        )}
                                        {item.status === "PUBLISHED" && (
                                            <>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => onEdit(item)}
                                                    disabled={isPending}
                                                >
                                                    Edit
                                                </Button>
                                                <ConfirmActionAlertDialog
                                                    trigger={
                                                        <Button variant="outline" size="sm" disabled={isPending}>
                                                            Archive
                                                        </Button>
                                                    }
                                                    title="Archive winner?"
                                                    description="This winner will no longer appear on the homepage."
                                                    confirmLabel="Archive"
                                                    pendingLabel="Archiving..."
                                                    onConfirm={() => onArchive(item.id)}
                                                />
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
    );
}
