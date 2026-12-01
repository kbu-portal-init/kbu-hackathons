import { format } from "date-fns";
import { ExternalLink, Github, Globe, UserRound } from "lucide-react";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { BackButton } from "@/components/back-button";
import { PanelDetailSkeleton } from "@/components/dashboard-skeletons";
import { TeamLogo } from "@/components/team-logo";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireOrganizerOrAdmin } from "@/lib/auth/guards";
import { getTeamDetail } from "@/lib/data/teams";
import { formatProgram, formatRole } from "@/lib/util";
import { TeamActions } from "../_components/team-actions";
import { ReopenSubmissionButton } from "./_components/reopen-submission-button";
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
    const verifiedCount = team.members.filter((m) => m.verifiedAt).length;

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
                                <Badge variant={team.banned ? "destructive" : "outline"}>
                                    {team.banned ? "Banned" : "Active"}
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
            <div className="grid gap-6 lg:grid-cols-2">
                <Panel title="Team information">
                    <div className="grid gap-3 text-sm sm:grid-cols-2">
                        <Info label="Registration" value={team.registrationStatus} />
                        <Info
                            label="Account"
                            value={team.archivedAt ? "Archived" : team.banned ? "Banned" : "Active"}
                        />{" "}
                        <Info label="Program" value={formatRole(team.program)} />
                        <Info label="Created" value={format(new Date(team.createdAt), "PPP p")} />
                        <Info label="Updated" value={format(new Date(team.updatedAt), "PPP p")} />
                        <Info
                            label="Submitted"
                            value={team.submittedAt ? format(new Date(team.submittedAt), "PPP p") : "Not submitted"}
                        />
                        <Info label="Members" value={String(team.memberCount)} />
                    </div>
                </Panel>
                <Panel title="Registration notes">
                    <p className="text-sm text-muted-foreground">{team.applicationNotes || "No application notes."}</p>
                </Panel>
            </div>
            <TeamRoster teamId={team.id} members={team.members} />
            <Panel title="Submission">
                {team.submission ? (
                    <div className="space-y-4 text-sm">
                        <div>
                            <h3 className="font-display text-lg font-bold text-foreground">{team.submission.title}</h3>
                            <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                                {team.submission.summary || "No summary."}
                            </p>
                        </div>
                        <div className="grid gap-4 border-t-2 border-border/15 pt-4 text-sm sm:grid-cols-2">
                            <Info label="Problem" value={team.submission.problem} />
                            <Info label="Target users" value={team.submission.targetUsers} />
                            <Info label="Solution" value={team.submission.solution} />
                            <Info label="Technology" value={team.submission.technologyStack} />
                            <Info label="Additional notes" value={team.submission.additionalNotes || "None"} />
                        </div>
                        <div className="flex flex-wrap gap-3">
                            {team.submission.repositoryUrl && (
                                <a
                                    className="font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-4"
                                    href={team.submission.repositoryUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    Repository
                                </a>
                            )}
                            {team.submission.demoUrl && (
                                <a
                                    className="font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-4"
                                    href={team.submission.demoUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    Demo
                                </a>
                            )}
                            {team.submission.presentationUrl && (
                                <a
                                    className="font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-4"
                                    href={team.submission.presentationUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    Presentation
                                </a>
                            )}
                            {team.submission.demoVideoUrl && (
                                <a
                                    className="font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-4"
                                    href={team.submission.demoVideoUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    Demo video
                                </a>
                            )}
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-3">
                                <Badge
                                    variant={
                                        team.submission.status === "SUBMITTED"
                                            ? "default"
                                            : team.submission.status === "REOPENED"
                                              ? "outline"
                                              : "secondary"
                                    }
                                >
                                    {team.submission.status === "SUBMITTED"
                                        ? "Final submission"
                                        : team.submission.status === "REOPENED"
                                          ? "Reopened for editing"
                                          : "Draft"}

            <div className="grid grid-cols-2 gap-x-4 gap-y-3 border-2 border-border/15 bg-card p-4 sm:grid-cols-3">
                <DetailField label="Program" value={formatProgram(team.program)} />
                <DetailField label="Members" value={String(team.memberCount)} />
                <DetailField label="Submissions" value={String(team.submissionCount)} />
                <DetailField label="Registration" value={team.registrationStatus} />
                <DetailField
                    label="Submitted"
                    value={team.submittedAt ? format(new Date(team.submittedAt), "PPP") : "Not submitted"}
                />
                <DetailField label="Created" value={format(new Date(team.createdAt), "PPP")} />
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

            <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-3">
                    <p className="text-xs font-medium text-muted-foreground">Team members ({team.members.length})</p>
                    <p className="text-xs text-muted-foreground">
                        {verifiedCount} of {team.members.length} verified
                    </p>
                </div>
                <ul className="divide-y-2 divide-border/15 border-2 border-border bg-card md:hidden">
                    {team.members.map((m) => (
                        <li key={m.id} className="p-3">
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex min-w-0 items-center gap-3">
                                    <MemberAvatar imageUrl={m.imageUrl} name={m.name} />
                                    <div className="min-w-0">
                                        <p className="truncate font-medium">{m.name}</p>
                                        <p className="text-xs text-muted-foreground">{formatRole(m.role)}</p>
                                    </div>
                                </div>
                                <Badge variant={m.verifiedAt ? "outline" : "accent"}>
                                    {m.verifiedAt ? "Verified" : "Pending"}
                                </Badge>
                            </div>
                            <p className="mt-1 truncate text-xs text-muted-foreground">{m.email}</p>
                        </li>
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
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {team.members.map((m) => (
                                <TableRow key={m.id}>
                                    <TableCell>
                                        <div className="flex items-center gap-3">
                                            <MemberAvatar imageUrl={m.imageUrl} name={m.name} />
                                            <span className="font-medium">{m.name}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell>{formatRole(m.role)}</TableCell>
                                    <TableCell className="text-muted-foreground">{m.email}</TableCell>
                                    <TableCell>
                                        <Badge variant={m.verifiedAt ? "outline" : "accent"}>
                                            {m.verifiedAt ? "Verified" : "Pending"}
                                        </Badge>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </div>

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
                            {submission.status === "SUBMITTED" ? (
                                <div className="sm:shrink-0">
                                    <ReopenSubmissionButton submissionId={submission.id} />
                                </div>
                            ) : null}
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

function MemberAvatar({ imageUrl, name }: { imageUrl: string | null; name: string }) {
    return (
        <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden border-2 border-border bg-accent text-accent-foreground">
            {imageUrl ? (
                <Image
                    alt={`${name} profile photo`}
                    className="size-full object-cover"
                    height={40}
                    src={imageUrl}
                    unoptimized
                    width={40}
                />
            ) : (
                <UserRound aria-hidden className="size-5" />
            )}
        </span>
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
