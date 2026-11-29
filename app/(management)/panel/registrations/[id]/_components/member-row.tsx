"use client";

import { CheckCircle2, Loader2, Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { manuallyVerifyStudentEmail, resendStudentEmailVerification } from "@/actions/management/registrations";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import { formatRole } from "@/lib/util";

type Member = {
    id: string;
    name: string;
    role: string;
    email: string;
    verifiedAt: string | null;
};

function useMemberActions(member: Member) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [action, setAction] = useState<"resend" | "verify" | null>(null);
    const [confirmOpen, setConfirmOpen] = useState(false);

    const run = (kind: "resend" | "verify") => {
        setAction(kind);
        startTransition(async () => {
            const result =
                kind === "resend"
                    ? await resendStudentEmailVerification({ teamMemberId: member.id })
                    : await manuallyVerifyStudentEmail({ teamMemberId: member.id });
            setAction(null);
            if (!result.ok) {
                toast.error(result.error.message);
                return;
            }
            toast.success(kind === "resend" ? "Verification email sent" : "Email manually verified");
            if (kind === "verify") {
                setConfirmOpen(false);
                router.refresh();
            }
        });
    };

    return { isVerified: member.verifiedAt !== null, isPending, action, confirmOpen, setConfirmOpen, run };
}

type MemberActions = ReturnType<typeof useMemberActions>;

function VerificationBadge({ verified }: { verified: boolean }) {
    return verified ? (
        <Badge variant="outline" className="w-fit gap-1">
            <CheckCircle2 className="size-3" />
            Verified
        </Badge>
    ) : (
        <Badge variant="secondary" className="w-fit gap-1">
            <Mail className="size-3" />
            Pending
        </Badge>
    );
}

function MemberActionButtons({ member, a, className }: { member: Member; a: MemberActions; className?: string }) {
    return (
        <>
            <div className={className}>
                <Button variant="outline" size="sm" disabled={a.isPending} onClick={() => a.run("resend")}>
                    {a.action === "resend" && a.isPending ? <Loader2 className="size-4 animate-spin" /> : "Resend"}
                </Button>
                <Button variant="outline" size="sm" disabled={a.isPending} onClick={() => a.setConfirmOpen(true)}>
                    {a.action === "verify" && a.isPending ? (
                        <Loader2 className="size-4 animate-spin" />
                    ) : (
                        "Verify manually"
                    )}
                </Button>
            </div>

            <AlertDialog open={a.confirmOpen} onOpenChange={a.setConfirmOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle className="font-display">Verify email manually</AlertDialogTitle>
                        <AlertDialogDescription>
                            Mark <span className="font-medium">{member.email}</span> as verified without an email link.
                            Use this only when you have confirmed the address outside the system.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="flex-col-reverse sm:flex-row">
                        <AlertDialogCancel disabled={a.isPending}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            disabled={a.isPending}
                            onClick={(e) => {
                                e.preventDefault();
                                a.run("verify");
                            }}
                        >
                            {a.action === "verify" && a.isPending ? "Verifying..." : "Verify manually"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

export function MemberCard({ member }: { member: Member }) {
    const a = useMemberActions(member);
    return (
        <li className="flex flex-col gap-3 p-3">
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <p className="font-medium">
                        {member.name}
                        <span className="ml-2 text-xs font-normal text-muted-foreground">
                            {formatRole(member.role)}
                        </span>
                    </p>
                    <p className="break-all text-xs text-muted-foreground">{member.email}</p>
                </div>
                <VerificationBadge verified={a.isVerified} />
            </div>
            {!a.isVerified && <MemberActionButtons member={member} a={a} className="grid grid-cols-2 gap-2" />}
        </li>
    );
}

export function MemberTableRow({ member }: { member: Member }) {
    const a = useMemberActions(member);
    return (
        <TableRow>
            <TableCell className="font-medium">{member.name}</TableCell>
            <TableCell>{formatRole(member.role)}</TableCell>
            <TableCell className="break-all">{member.email}</TableCell>
            <TableCell>
                <VerificationBadge verified={a.isVerified} />
            </TableCell>
            <TableCell>
                {!a.isVerified && (
                    <MemberActionButtons member={member} a={a} className="flex items-center justify-end gap-2" />
                )}
            </TableCell>
        </TableRow>
    );
}
