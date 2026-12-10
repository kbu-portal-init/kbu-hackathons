import Image from "next/image";
import type { FieldValues, UseFormReturn } from "react-hook-form";
import { FileUpload } from "@/components/file-upload";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { WinnerSubmissionOptionDTO } from "@/lib/contracts/winners";

type FormFields = {
    winnerId?: string;
    placement?: "FIRST_RUNNER_UP" | "WINNER" | "SECOND_RUNNER_UP";
    submissionId?: string;
    summary?: string | null;
    imageUrl?: string;
};
type Props<TInput extends FormFields, TOutput extends FieldValues = TInput> = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    form: UseFormReturn<TInput, unknown, TOutput>;
    title: string;
    description: string;
    submitLabel: string;
    pendingLabel: string;
    isPending: boolean;
    submissions: WinnerSubmissionOptionDTO[];
    onSubmit: (values: TOutput) => void;
};

export function WinnerFormDialog<TInput extends FormFields, TOutput extends FieldValues = TInput>(
    props: Props<TInput, TOutput>,
) {
    const { form } = props;
    const typedForm = form as unknown as UseFormReturn<FormFields>;
    const { register, watch, setValue, formState } = typedForm;
    const imageUrl = watch("imageUrl");
    const placement = watch("placement") ?? "WINNER";
    const submissionId = watch("submissionId") ?? "";
    const winnerId = watch("winnerId");
    const selectedSubmission = props.submissions.find((submission) => submission.id === submissionId);
    const errors = formState.errors;
    const close = (open: boolean) => {
        if (!open) form.reset();
        props.onOpenChange(open);
    };

    return (
        <Dialog open={props.open} onOpenChange={close}>
            <DialogContent className="max-h-[90vh] overflow-y-auto p-0 sm:max-w-lg">
                <div className="border-t-4 border-t-primary">
                    <DialogHeader className="px-6 pb-2 pt-6">
                        <DialogTitle className="font-display text-xl font-bold tracking-tight">
                            {props.title}
                        </DialogTitle>
                        <DialogDescription className="mt-1.5 text-sm leading-6">{props.description}</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={form.handleSubmit(props.onSubmit)} className="px-6 pb-6 pt-5">
                        <FieldGroup className="gap-5">
                            <Field data-invalid={!!errors.placement}>
                                <FieldLabel htmlFor="winner-placement">Placement</FieldLabel>
                                <Select
                                    value={placement}
                                    onValueChange={(value) =>
                                        setValue("placement", value as FormFields["placement"], {
                                            shouldDirty: true,
                                            shouldValidate: true,
                                        })
                                    }
                                >
                                    <SelectTrigger id="winner-placement" aria-invalid={!!errors.placement}>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent alignItemWithTrigger={false}>
                                        <SelectItem value="FIRST_RUNNER_UP">1st Runner-Up</SelectItem>
                                        <SelectItem value="WINNER">Winner</SelectItem>
                                        <SelectItem value="SECOND_RUNNER_UP">2nd Runner-Up</SelectItem>
                                    </SelectContent>
                                </Select>
                                {errors.placement && <FieldError errors={[errors.placement]} />}
                            </Field>
                            <Field data-invalid={!!errors.submissionId}>
                                <FieldLabel htmlFor="winner-submission">Submitted team project</FieldLabel>
                                <Select
                                    value={submissionId}
                                    onValueChange={(value) =>
                                        setValue("submissionId", value ?? "", {
                                            shouldDirty: true,
                                            shouldValidate: true,
                                        })
                                    }
                                >
                                    <SelectTrigger id="winner-submission" aria-invalid={!!errors.submissionId}>
                                        <SelectValue placeholder="Select a submitted project" />
                                    </SelectTrigger>
                                    <SelectContent alignItemWithTrigger={false}>
                                        {props.submissions.map((submission) => {
                                            const occupiedByOther =
                                                submission.winnerId !== null && submission.winnerId !== winnerId;
                                            const unavailable = submission.status !== "SUBMITTED" || occupiedByOther;
                                            return (
                                                <SelectItem
                                                    key={submission.id}
                                                    value={submission.id}
                                                    disabled={unavailable}
                                                >
                                                    {submission.teamName} — {submission.projectName}
                                                    {submission.status !== "SUBMITTED" ? " · Not submitted" : ""}
                                                    {occupiedByOther ? " · Already selected" : ""}
                                                </SelectItem>
                                            );
                                        })}
                                    </SelectContent>
                                </Select>
                                {props.submissions.length === 0 ? (
                                    <p className="text-sm leading-6 text-muted-foreground">
                                        No team projects are available yet. A submission must be finalized first.
                                    </p>
                                ) : null}
                                {errors.submissionId && <FieldError errors={[errors.submissionId]} />}
                            </Field>
                            <Field data-invalid={!!errors.summary}>
                                <FieldLabel htmlFor="winner-summary">
                                    Winner summary override{" "}
                                    <span className="font-normal text-muted-foreground">(optional)</span>
                                </FieldLabel>
                                <Textarea
                                    id="winner-summary"
                                    {...register("summary")}
                                    rows={5}
                                    placeholder="Optional text shown with the linked project"
                                    aria-invalid={!!errors.summary}
                                />
                                {errors.summary && <FieldError errors={[errors.summary]} />}
                            </Field>
                            <Field data-invalid={!!errors.imageUrl}>
                                <FieldLabel>
                                    Winner image override{" "}
                                    <span className="font-normal text-muted-foreground">(optional)</span>
                                </FieldLabel>
                                {(imageUrl || selectedSubmission?.teamImageUrl) && (
                                    <div className="overflow-hidden border-2 border-border">
                                        <Image
                                            src={imageUrl || selectedSubmission?.teamImageUrl || ""}
                                            alt={`${selectedSubmission?.teamName ?? "Team"} project preview`}
                                            width={800}
                                            height={450}
                                            className="aspect-video w-full object-cover"
                                            unoptimized
                                        />
                                    </div>
                                )}
                                <div className="space-y-3">
                                    <FileUpload
                                        category="winner-image"
                                        accept="image/jpeg,image/png,image/webp"
                                        currentFile={imageUrl}
                                        onUploadComplete={(url) =>
                                            setValue("imageUrl", url, { shouldDirty: true, shouldValidate: true })
                                        }
                                        label="Upload winner image"
                                        uploadHint="JPG, PNG, or WEBP"
                                        inputId="winner-image-upload"
                                        variant="detailed"
                                    />
                                    {imageUrl ? (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                setValue("imageUrl", "", { shouldDirty: true, shouldValidate: true })
                                            }
                                        >
                                            Clear image override
                                        </Button>
                                    ) : null}
                                </div>
                                {errors.imageUrl && <FieldError errors={[errors.imageUrl]} />}
                            </Field>
                        </FieldGroup>
                        <DialogFooter className="mt-6 -mx-6 border-t-2 border-border/15 px-6 pt-4">
                            <Button
                                variant="outline"
                                type="button"
                                onClick={() => close(false)}
                                disabled={props.isPending}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={props.isPending}>
                                {props.isPending ? props.pendingLabel : props.submitLabel}
                            </Button>
                        </DialogFooter>
                    </form>
                </div>
            </DialogContent>
        </Dialog>
    );
}
