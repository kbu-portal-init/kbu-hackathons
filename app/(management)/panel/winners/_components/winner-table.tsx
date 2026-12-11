"use client";

import Image from "next/image";
import Link from "next/link";
import { ConfirmActionAlertDialog } from "@/components/confirm-action-alert-dialog";
import { TeamPhoto } from "@/components/team-photo";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { WinnerDTO, WinnerPlacement, WinnerStatus } from "@/lib/contracts/winners";
import { formatDateForDisplay } from "@/lib/utils/date-format";

type Props = {
    items: WinnerDTO[];
    isPending: boolean;
    onEdit: (winner: WinnerDTO) => void;
    onPublish: (id: string) => void;
    onPublishToHome: (id: string) => Promise<boolean>;
    onUnpublishFromHome: (id: string) => Promise<boolean>;
    onArchive: (id: string) => Promise<boolean>;
    onUnarchive: (id: string) => Promise<boolean>;
    onDelete: (id: string) => Promise<boolean>;
};
const placementLabels: Record<WinnerPlacement, string> = {
    FIRST_RUNNER_UP: "1st Runner-Up",
    WINNER: "Winner",
    SECOND_RUNNER_UP: "2nd Runner-Up",
};
const statusLabels: Record<WinnerStatus, string> = {
    DRAFT: "Draft",
    PUBLISHED: "Stage ready",
    ARCHIVED: "Archived",
};

export function WinnerTable({
    items,
    isPending,
    onEdit,
    onPublish,
    onPublishToHome,
    onUnpublishFromHome,
    onArchive,
    onUnarchive,
    onDelete,
}: Props) {
    return (
        <div className="border-2 border-border bg-card">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Placement</TableHead>
                        <TableHead>Team / project</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Stage</TableHead>
                        <TableHead>Homepage</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {items.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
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
                                            <TeamPhoto
                                                imageUrl={item.imageUrl}
                                                logoUrl={item.teamLogoUrl}
                                                name={item.teamName}
                                                placeholder={
                                                    <Image
                                                        src="/images/kbu.webp"
                                                        alt=""
                                                        fill
                                                        sizes="48px"
                                                        className="object-cover"
                                                    />
                                                }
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
                                    <Badge variant="outline">{statusLabels[item.status]}</Badge>
                                </TableCell>
                                <TableCell>
                                    {item.stageReadyAt ? (
                                        <span className="text-sm">Ready {formatDateForDisplay(item.stageReadyAt)}</span>
                                    ) : (
                                        <span className="text-sm text-muted-foreground">Not ready</span>
                                    )}
                                </TableCell>
                                <TableCell>
                                    {item.publishedAt ? (
                                        <span className="text-sm">
                                            Visible {formatDateForDisplay(item.publishedAt)}
                                        </span>
                                    ) : (
                                        <span className="text-sm text-muted-foreground">Hidden</span>
                                    )}
                                </TableCell>
                                <TableCell>
                                    <div className="flex justify-end gap-2">
                                        <Link
                                            href={`/winner-stage/preview/${item.id}`}
                                            className={buttonVariants({ variant: "outline", size: "sm" })}
                                        >
                                            View
                                        </Link>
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
                                                    Prepare for stage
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
                                                {item.publishedAt ? (
                                                    <ConfirmActionAlertDialog
                                                        trigger={
                                                            <Button variant="outline" size="sm" disabled={isPending}>
                                                                Hide homepage
                                                            </Button>
                                                        }
                                                        title="Hide winner from homepage?"
                                                        description="The winner will remain ready for the protected reveal but disappear from the homepage."
                                                        confirmLabel="Hide homepage"
                                                        pendingLabel="Hiding..."
                                                        onConfirm={() => onUnpublishFromHome(item.id)}
                                                    />
                                                ) : (
                                                    <Button
                                                        variant="accent"
                                                        size="sm"
                                                        onClick={() => void onPublishToHome(item.id)}
                                                        disabled={isPending}
                                                    >
                                                        Show homepage
                                                    </Button>
                                                )}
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
                                        {item.status === "ARCHIVED" && (
                                            <ConfirmActionAlertDialog
                                                trigger={
                                                    <Button variant="outline" size="sm" disabled={isPending}>
                                                        Unarchive
                                                    </Button>
                                                }
                                                title="Unarchive winner?"
                                                description="This winner will be ready for the protected reveal again, but remain hidden from the homepage."
                                                confirmLabel="Unarchive"
                                                pendingLabel="Unarchiving..."
                                                onConfirm={() => onUnarchive(item.id)}
                                            />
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
