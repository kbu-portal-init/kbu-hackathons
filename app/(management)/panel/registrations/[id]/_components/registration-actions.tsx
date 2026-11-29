"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { approveRegistrationRequest, rejectRegistrationRequest } from "@/actions/management/registrations";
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
import { Textarea } from "@/components/ui/textarea";
import type { RejectRegistrationInput } from "@/lib/contracts/registration";
import { rejectRegistrationSchema } from "@/lib/contracts/registration";
import { applyActionFieldErrors } from "@/lib/validation/react-hook-form";

export function RegistrationActions({
    registrationId,
    unverifiedCount = 0,
}: {
    registrationId: string;
    unverifiedCount?: number;
}) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [rejectOpen, setRejectOpen] = useState(false);
    const [approveOpen, setApproveOpen] = useState(false);

    const rejectForm = useForm<RejectRegistrationInput>({
        resolver: zodResolver(rejectRegistrationSchema),
        defaultValues: { registrationId, reason: "" },
    });

    const onApprove = () => {
        startTransition(async () => {
            const result = await approveRegistrationRequest({ registrationId });
            if (!result.ok) {
                toast.error(result.error.message);
                return;
            }
            toast.success("Registration approved. Password setup link sent to leader");
            setApproveOpen(false);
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
            setRejectOpen(false);
            rejectForm.reset();
            router.refresh();
        });
    };

    const hasUnverified = unverifiedCount > 0;
    const approveDisabled = isPending || hasUnverified;

    return (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-border bg-background p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:static md:border-0 md:bg-transparent md:p-0">
            {hasUnverified && (
                <p role="status" className="mb-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <AlertCircle className="size-3.5 shrink-0" />
                    {unverifiedCount} member{unverifiedCount > 1 ? "s" : ""} must verify their email before approval.
                </p>
            )}
            <div className="grid grid-cols-2 gap-2 md:flex">
                <Button onClick={() => setApproveOpen(true)} disabled={approveDisabled}>
                    {isPending ? <Loader2 className="size-4 animate-spin" /> : "Approve"}
                </Button>
                <Button variant="destructive" onClick={() => setRejectOpen(true)} disabled={isPending}>
                    Reject
                </Button>
            </div>

            <Dialog open={rejectOpen} onOpenChange={(open) => !open && setRejectOpen(false)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Reject registration</DialogTitle>
                        <DialogDescription>This action sends a rejection email to the team leader.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={rejectForm.handleSubmit(onReject)}>
                        <FieldGroup>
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
                        <DialogFooter className="mt-4 flex-col-reverse sm:flex-row">
                            <Button
                                variant="outline"
                                type="button"
                                onClick={() => setRejectOpen(false)}
                                disabled={isPending}
                            >
                                Cancel
                            </Button>
                            <Button variant="destructive" type="submit" disabled={isPending}>
                                {isPending ? "Rejecting..." : "Reject registration"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog open={approveOpen} onOpenChange={(open) => !open && setApproveOpen(false)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Approve registration</DialogTitle>
                        <DialogDescription>
                            This provisions the team account and sends a password setup link to the leader.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="mt-4 flex-col-reverse sm:flex-row">
                        <Button
                            variant="outline"
                            type="button"
                            onClick={() => setApproveOpen(false)}
                            disabled={isPending}
                        >
                            Cancel
                        </Button>
                        <Button type="button" disabled={isPending} onClick={onApprove}>
                            {isPending ? "Approving..." : "Approve registration"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
