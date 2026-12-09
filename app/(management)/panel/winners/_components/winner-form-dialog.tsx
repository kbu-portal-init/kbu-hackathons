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
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type FormFields = {
    winnerId?: string;
    placement?: "FIRST_RUNNER_UP" | "WINNER" | "SECOND_RUNNER_UP";
    teamName?: string;
    projectName?: string;
    summary?: string;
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
                            <Field data-invalid={!!errors.teamName}>
                                <FieldLabel htmlFor="winner-team">Team name</FieldLabel>
                                <Input
                                    id="winner-team"
                                    {...register("teamName")}
                                    placeholder="Team name"
                                    aria-invalid={!!errors.teamName}
                                />
                                {errors.teamName && <FieldError errors={[errors.teamName]} />}
                            </Field>
                            <Field data-invalid={!!errors.projectName}>
                                <FieldLabel htmlFor="winner-project">Project name</FieldLabel>
                                <Input
                                    id="winner-project"
                                    {...register("projectName")}
                                    placeholder="Project name"
                                    aria-invalid={!!errors.projectName}
                                />
                                {errors.projectName && <FieldError errors={[errors.projectName]} />}
                            </Field>
                            <Field data-invalid={!!errors.summary}>
                                <FieldLabel htmlFor="winner-summary">Project summary</FieldLabel>
                                <Textarea
                                    id="winner-summary"
                                    {...register("summary")}
                                    rows={5}
                                    placeholder="What did the team build?"
                                    aria-invalid={!!errors.summary}
                                />
                                {errors.summary && <FieldError errors={[errors.summary]} />}
                            </Field>
                            <Field data-invalid={!!errors.imageUrl}>
                                <FieldLabel>
                                    Project image <span className="font-normal text-muted-foreground">(optional)</span>
                                </FieldLabel>
                                {imageUrl && (
                                    <div className="overflow-hidden border-2 border-border">
                                        <Image
                                            src={imageUrl}
                                            alt="Winner project preview"
                                            width={800}
                                            height={450}
                                            className="aspect-video w-full object-cover"
                                            unoptimized
                                        />
                                    </div>
                                )}
                                <FileUpload
                                    category="winner-image"
                                    accept="image/jpeg,image/png,image/webp"
                                    currentFile={imageUrl}
                                    onUploadComplete={(url) =>
                                        setValue("imageUrl", url, { shouldDirty: true, shouldValidate: true })
                                    }
                                    label="Upload project image"
                                    uploadHint="JPG, PNG, or WEBP"
                                    inputId="winner-image-upload"
                                    variant="detailed"
                                />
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
