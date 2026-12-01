import { format } from "date-fns";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackButton } from "@/components/back-button";
import { PanelDetailSkeleton } from "@/components/dashboard-skeletons";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireOrganizerOrAdmin } from "@/lib/auth/guards";
import { getRegistrationDetail } from "@/lib/data/registrations";
import { formatProgram } from "@/lib/util";
import { MemberCard, MemberTableRow } from "./_components/member-row";
import { RegistrationActions } from "./_components/registration-actions";
import { RegistrationCrudActions } from "./_components/registration-crud-actions";

function StatusBadge({ status }: { status: string }) {
    switch (status) {
        case "PENDING":
            return <Badge variant="accent">Pending</Badge>;
        case "APPROVED":
            return <Badge variant="outline">Approved</Badge>;
        case "REJECTED":
            return <Badge variant="destructive">Rejected</Badge>;
        case "WITHDRAWN":
            return <Badge variant="secondary">Withdrawn</Badge>;
        default:
            return <Badge variant="secondary">{status}</Badge>;
    }
}

export default async function RegistrationDetailPage({ params }: { params: Promise<{ id: string }> }) {
    await requireOrganizerOrAdmin();

    return (
        <Suspense
            fallback={
                <main className="space-y-8">
                    <PanelDetailSkeleton />
                </main>
            }
        >
            {params.then(({ id }) => (
                <RegistrationDetailContent id={id} />
            ))}
        </Suspense>
    );
}

async function RegistrationDetailContent({ id }: { id: string }) {
    const item = await getRegistrationDetail(id);

    if (!item) notFound();

    const verifiedCount = item.members.filter((m) => m.verifiedAt).length;

    return (
        <main className={`space-y-8 ${item.status === "PENDING" ? "pb-28 md:pb-0" : ""}`}>
            <div className="flex items-start gap-3 sm:items-center sm:gap-4">
                <BackButton fallbackHref="/panel/registrations" />
                <div className="min-w-0 space-y-1">
                    <h1 className="font-display text-[clamp(1.5rem,5vw,3rem)] font-bold leading-tight tracking-tight break-words text-foreground">
                        {item.teamName}
                    </h1>
                    <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                        <StatusBadge status={item.status} />
                        <span className="truncate">{item.loginName}</span>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-3 border-2 border-border/15 bg-card p-4 sm:grid-cols-3">
                <DetailField label="Program" value={formatProgram(item.program)} />
                <DetailField label="Leader" value={item.leaderName || "Not set"} />
                <div className="col-span-2 sm:col-span-1">
                    <DetailField label="Leader email">
                        <p className="text-sm break-all">{item.leaderEmail || "Not set"}</p>
                    </DetailField>
                </div>
            </div>

            <RegistrationCrudActions
                registrationId={item.id}
                status={item.status}
                applicationNotes={item.applicationNotes}
            />
            <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-3">
                    <p className="text-xs font-medium text-muted-foreground">Team members ({item.members.length})</p>
                    <p className="text-xs text-muted-foreground">
                        {verifiedCount} of {item.members.length} verified
                    </p>
                </div>
                <ul className="divide-y-2 divide-border/15 border-2 border-border bg-card md:hidden">
                    {item.members.map((m) => (
                        <MemberCard key={m.id} member={m} />
                    ))}
                </ul>
                <div className="hidden border-2 border-border bg-card md:block">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Role</TableHead>
                                <TableHead>Email</TableHead>
                                <TableHead>Verification</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {item.members.map((m) => (
                                <MemberTableRow key={m.id} member={m} />
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {item.reviews.length > 0 && (
                <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground">Review history</p>
                    <div className="space-y-2">
                        {item.reviews.map((r) => (
                            <div key={r.id} className="flex items-start gap-3 text-sm">
                                <StatusBadge status={r.decision} />
                                <div>
                                    {r.reason && <p>{r.reason}</p>}
                                    <p className="text-xs text-muted-foreground">
                                        {format(new Date(r.createdAt), "MMM d, yyyy 'at' h:mm a")}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className="flex flex-col gap-1 text-xs text-muted-foreground sm:flex-row sm:justify-between">
                <span>Submitted {item.submittedAt ? format(new Date(item.submittedAt), "PPP") : "Not submitted"}</span>
                <span>Created {format(new Date(item.createdAt), "PPP")}</span>
            </div>

            {item.status === "PENDING" && (
                <RegistrationActions registrationId={item.id} unverifiedCount={item.members.length - verifiedCount} />
            )}
        </main>
    );
}

function DetailField({ label, value, children }: { label: string; value?: string; children?: React.ReactNode }) {
    return (
        <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">{label}</p>
            {children ?? <p className="text-sm">{value}</p>}
        </div>
    );
}
