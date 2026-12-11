import { format } from "date-fns";
import { ExternalLink, Github, Globe } from "lucide-react";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { BackButton } from "@/components/back-button";
import { PanelDetailSkeleton } from "@/components/dashboard-skeletons";
import { TeamLogo } from "@/components/team-logo";
import { Badge } from "@/components/ui/badge";
import { requireOrganizerOrAdmin } from "@/lib/auth/guards";
import { getTeamDetail } from "@/lib/data/teams";
import { formatProgram } from "@/lib/util";
import { TeamActions } from "../_components/team-actions";
import { ExportSubmissionButton } from "./_components/export-submission-button";
import { ReopenSubmissionButton } from "./_components/reopen-submission-button";
import { TeamPhotoEditor } from "./_components/team-photo-editor";
import { TeamRoster } from "./_components/team-roster";

export default function PanelTeamDetailPage({ params }: { params: Promise<{ teamId: string }> }) {
    return (
        <Suspense
            fallback={
                <main className="space-y-8">
                    <PanelDetailSkeleton />
                </main>
            }
        >
            {params.then(({ teamId }) => (
                <TeamDetailContent teamId={teamId} />
            ))}
        </Suspense>
    );
}

async function TeamDetailContent({ teamId }: { teamId: string }) {
    await requireOrganizerOrAdmin();
    const team = await getTeamDetail(teamId);
    if (!team) notFound();

    const submission = team.submission;

    return (
        <main className="space-y-8">
            <div className="space-y-3">
                <BackButton fallbackHref="/panel/teams" />
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-3 sm:items-center sm:gap-4">
                        <TeamLogo imageUrl={team.imageUrl} name={team.displayName} size="large" />
                        <div className="min-w-0 space-y-1">
                            <h1 className="font-display text-[clamp(1.5rem,5vw,3rem)] font-bold leading-tight tracking-tight wrap-break-word text-foreground">
                                {team.displayName}
                            </h1>
                            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                                <Badge
                                    variant={team.archivedAt ? "secondary" : team.banned ? "destructive" : "outline"}
                                >
                                    {team.archivedAt ? "Archived" : team.banned ? "Banned" : "Active"}
                                </Badge>
                                <span className="truncate">{team.loginName}</span>
                            </div>
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-2 sm:shrink-0">
                        <TeamActions team={team} />
                    </div>
                </div>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 border-2 border-border/15 bg-card p-4 sm:grid-cols-3">
                <DetailField label="Program" value={formatProgram(team.program)} />
                <DetailField label="Members" value={String(team.memberCount)} />
                <DetailField label="Submissions" value={String(team.submissionCount)} />
                <DetailField label="Registration" value={team.registrationStatus} />
                <DetailField label="Account" value={team.archivedAt ? "Archived" : team.banned ? "Banned" : "Active"} />
                <DetailField
                    label="Submitted"
                    value={team.submittedAt ? format(new Date(team.submittedAt), "PPP") : "Not submitted"}
                />
                <DetailField label="Created" value={format(new Date(team.createdAt), "PPP")} />
                <DetailField label="Updated" value={format(new Date(team.updatedAt), "PPP")} />
            </div>

            {team.banned && team.banReason ? (
                <div className="space-y-1 border-2 border-destructive/30 bg-destructive/5 p-4">
                    <p className="text-xs font-medium text-destructive">Ban reason</p>
                    <p className="text-sm">{team.banReason}</p>
                    {team.banExpires ? (
                        <p className="text-xs text-muted-foreground">
                            Expires {format(new Date(team.banExpires), "PPP 'at' h:mm a")}
                        </p>
                    ) : null}
                </div>
            ) : null}

            {team.applicationNotes ? (
                <div className="space-y-1 border-2 border-border/15 bg-card p-4">
                    <p className="text-xs font-medium text-muted-foreground">Application notes</p>
                    <p className="text-sm">{team.applicationNotes}</p>
                </div>
            ) : null}

            <TeamRoster teamId={team.id} members={team.members} />

            <TeamPhotoEditor
                teamId={team.id}
                name={team.displayName}
                imageUrl={team.teamImageUrl}
                logoUrl={team.imageUrl}
            />

            {team.reviews.length > 0 ? (
                <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground">Review history</p>
                    <div className="space-y-2">
                        {team.reviews.map((r) => (
                            <div key={r.id} className="flex items-start gap-3 text-sm">
                                <ReviewBadge decision={r.decision} />
                                <div>
                                    {r.reason ? <p>{r.reason}</p> : null}
                                    <p className="text-xs text-muted-foreground">
                                        {format(new Date(r.createdAt), "MMM d, yyyy 'at' h:mm a")}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            ) : null}

            <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">Submission</p>
                {submission ? (
                    <div className="space-y-4 border-2 border-border/15 bg-card p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0 space-y-1">
                                <p className="font-display text-lg font-semibold wrap-break-word">{submission.title}</p>
                                <Badge variant={submission.status === "SUBMITTED" ? "accent" : "outline"}>
                                    {submission.status}
                                </Badge>
                            </div>
                            <div className="flex flex-wrap gap-2 sm:shrink-0">
                                <ExportSubmissionButton teamId={team.id} />
                                {submission.status === "SUBMITTED" ? (
                                    <ReopenSubmissionButton submissionId={submission.id} />
                                ) : null}
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <TextField label="Summary" value={submission.summary} />
                            <TextField label="Problem" value={submission.problem} />
                            <TextField label="Target users" value={submission.targetUsers} />
                            <TextField label="Solution" value={submission.solution} />
                            <TextField label="Technology stack" value={submission.technologyStack} />
                            {submission.additionalNotes ? (
                                <TextField label="Additional notes" value={submission.additionalNotes} />
                            ) : null}
                        </div>

                        <div className="flex flex-wrap gap-2">
                            {submission.repositoryUrl ? (
                                <LinkChip
                                    href={submission.repositoryUrl}
                                    icon={<Github className="size-4" />}
                                    label="Repository"
                                />
                            ) : null}
                            {submission.demoUrl ? (
                                <LinkChip href={submission.demoUrl} icon={<Globe className="size-4" />} label="Demo" />
                            ) : null}
                            {submission.presentationUrl ? (
                                <LinkChip
                                    href={submission.presentationUrl}
                                    icon={<ExternalLink className="size-4" />}
                                    label="Presentation"
                                />
                            ) : null}
                            {submission.demoVideoUrl ? (
                                <LinkChip
                                    href={submission.demoVideoUrl}
                                    icon={<ExternalLink className="size-4" />}
                                    label="Demo video"
                                />
                            ) : null}
                        </div>

                        <p className="text-xs text-muted-foreground">
                            {submission.submittedAt
                                ? `Submitted ${format(new Date(submission.submittedAt), "PPP")}`
                                : `Created ${format(new Date(submission.createdAt), "PPP")}`}
                        </p>
                    </div>
                ) : (
                    <div className="border-2 border-border/15 bg-card p-4 text-sm text-muted-foreground">
                        No submission yet.
                    </div>
                )}
            </div>

            <div className="flex flex-col gap-1 text-xs text-muted-foreground sm:flex-row sm:justify-between">
                <span>Updated {format(new Date(team.updatedAt), "PPP")}</span>
                <span>Created {format(new Date(team.createdAt), "PPP")}</span>
            </div>
        </main>
    );
}
function DetailField({ label, value }: { label: string; value: string }) {
    return (
        <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">{label}</p>
            <p className="text-sm wrap-break-word">{value}</p>
        </div>
    );
}

function TextField({ label, value }: { label: string; value: string }) {
    return (
        <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">{label}</p>
            <p className="text-sm whitespace-pre-wrap wrap-break-word text-muted-foreground">{value}</p>
        </div>
    );
}

function LinkChip({ href, icon, label }: { href: string; icon: ReactNode; label: string }) {
    return (
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center gap-2 border-2 border-border/20 px-3 py-2 text-sm hover:bg-accent/20"
        >
            {icon}
            {label}
            <ExternalLink className="size-3.5 text-muted-foreground" />
        </a>
    );
}

function ReviewBadge({ decision }: { decision: string }) {
    switch (decision) {
        case "PENDING":
            return <Badge variant="accent">Pending</Badge>;
        case "APPROVED":
            return <Badge variant="outline">Approved</Badge>;
        case "REJECTED":
            return <Badge variant="destructive">Rejected</Badge>;
        default:
            return <Badge variant="secondary">{decision}</Badge>;
    }
}
