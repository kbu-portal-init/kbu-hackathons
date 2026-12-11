"use client";

import { CheckIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { saveSubmission } from "@/actions/participant/submissions";
import { ConfirmActionAlertDialog } from "@/components/confirm-action-alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { SubmissionDTO } from "@/lib/contracts/submissions";

const fields = [
    ["title", "Project title", "text", 120],
    ["summary", "Project summary", "textarea", 500],
    ["problem", "Problem statement", "textarea", 2000],
    ["targetUsers", "Target users", "text", 500],
    ["solution", "Solution description", "textarea", 3000],
    ["technologyStack", "Technology stack", "text", 1000],
    ["repositoryUrl", "Repository URL (Public)", "url", undefined],
    ["presentationUrl", "Pitch deck URL", "url", undefined],
    ["demoUrl", "Working demo URL", "url", undefined],
    ["demoVideoUrl", "Demo video URL", "url", undefined],
    ["additionalNotes", "Additional notes", "textarea", 2000],
] as const;

const presentationUrlHelperText =
    "Use a Google Slides, Google Drive, Canva, Figma, or hosted PDF link. Set sharing to 'Anyone with the link can view' so organizers can open it.";

type FormValues = Record<(typeof fields)[number][0], string>;

function initialValues(submission: SubmissionDTO | null): FormValues {
    return Object.fromEntries(
        fields.map(([name]) => [name, submission?.[name as keyof SubmissionDTO] ?? ""]),
    ) as FormValues;
}

export function SubmissionForm({
    submission,
    submissionOpen = true,
    deckDeadlineNote,
}: {
    submission: SubmissionDTO | null;
    submissionOpen?: boolean;
    deckDeadlineNote: string;
}) {
    const [values, setValues] = useState(() => initialValues(submission));
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
    const [draftSaved, setDraftSaved] = useState(false);
    const [finalized, setFinalized] = useState(false);
    const [isPending, startTransition] = useTransition();
    const locked = submission?.status === "SUBMITTED";

    function updateField(name: keyof FormValues, value: string) {
        setDraftSaved(false);
        setFinalized(false);
        setValues((current) => ({ ...current, [name]: value }));
    }

    function submit(finalize: boolean) {
        setError("");
        setFieldErrors({});
        setDraftSaved(false);
        setFinalized(false);
        startTransition(async () => {
            const result = await saveSubmission(values, finalize);
            if (!result.ok) {
                setError(result.error.message);
                setFieldErrors(result.error.fieldErrors ?? {});
                toast.error(result.error.message);
                return;
            }
            if (finalize) {
                setFinalized(true);
                toast.success("Submission finalized.");
            } else {
                setDraftSaved(true);
                toast.success("Draft saved.");
            }
        });
    }

    async function finalizeSubmission() {
        setError("");
        setFieldErrors({});
        setDraftSaved(false);
        setFinalized(false);
        const result = await saveSubmission(values, true);
        if (!result.ok) {
            setError(result.error.message);
            setFieldErrors(result.error.fieldErrors ?? {});
            toast.error(result.error.message);
            return false;
        }
        setFinalized(true);
        toast.success("Submission finalized.");
        return true;
    }

    return (
        <div className="mt-8 space-y-5">
            {locked && (
                <div className="border-2 border-border bg-accent p-4 font-medium text-accent-foreground">
                    This submission is finalized and is currently read-only. If you want changes, reach out to an
                    organizer.
                </div>
            )}
            {!submissionOpen && (
                <div className="border-2 border-border bg-accent p-4 font-medium text-accent-foreground">
                    Submissions are not currently open.
                </div>
            )}
            {error && (
                <div
                    role="alert"
                    className="border-2 border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive"
                >
                    {error}
                </div>
            )}
            <form
                className="space-y-5"
                onSubmit={(event) => {
                    event.preventDefault();
                    submit(false);
                }}
            >
                {fields.map(([name, label, type, maxLength]) => {
                    const fieldError = fieldErrors[name]?.[0];
                    const describedBy = [
                        name === "presentationUrl" ? `submission-${name}-description` : undefined,
                        fieldError ? `submission-${name}-error` : undefined,
                    ]
                        .filter(Boolean)
                        .join(" ");

                    return (
                        <label className="block space-y-2" htmlFor={`submission-${name}`} key={name}>
                            <span className="font-display text-sm font-semibold text-foreground">
                                {label}
                                {name === "presentationUrl"
                                    ? " (required to finalize)"
                                    : [
                                            "title",
                                            "summary",
                                            "problem",
                                            "targetUsers",
                                            "solution",
                                            "technologyStack",
                                            "repositoryUrl",
                                        ].includes(name)
                                      ? " *"
                                      : ""}
                            </span>
                            {type === "textarea" ? (
                                <Textarea
                                    id={`submission-${name}`}
                                    className="min-h-28"
                                    disabled={locked || isPending}
                                    readOnly={!submissionOpen}
                                    maxLength={maxLength}
                                    value={values[name]}
                                    aria-invalid={fieldError ? true : undefined}
                                    aria-describedby={describedBy || undefined}
                                    onChange={(event) => updateField(name, event.target.value)}
                                />
                            ) : (
                                <Input
                                    id={`submission-${name}`}
                                    disabled={locked || isPending}
                                    readOnly={!submissionOpen}
                                    maxLength={maxLength}
                                    type={type}
                                    value={values[name]}
                                    aria-invalid={fieldError ? true : undefined}
                                    aria-describedby={describedBy || undefined}
                                    onChange={(event) => updateField(name, event.target.value)}
                                />
                            )}
                            {name === "presentationUrl" && (
                                <p
                                    className="text-sm leading-6 text-muted-foreground"
                                    id={`submission-${name}-description`}
                                >
                                    {presentationUrlHelperText}
                                    <span className="mt-2 block font-medium text-foreground">{deckDeadlineNote}</span>
                                </p>
                            )}
                            {fieldError && (
                                <p className="text-sm text-destructive" id={`submission-${name}-error`}>
                                    {fieldError}
                                </p>
                            )}
                            {maxLength && (
                                <p className="text-right text-xs text-muted-foreground">
                                    {values[name].length}/{maxLength}
                                </p>
                            )}
                        </label>
                    );
                })}
                <div className="flex flex-col gap-3 border-t-2 border-border/15 pt-5 sm:flex-row sm:justify-end">
                    <Button
                        variant="outline"
                        className="px-5"
                        disabled={locked || isPending || !submissionOpen}
                        type="submit"
                    >
                        {isPending ? (
                            "Saving..."
                        ) : draftSaved ? (
                            <span className="inline-flex items-center gap-2">
                                <CheckIcon aria-hidden="true" className="size-4" />
                                Draft saved
                            </span>
                        ) : (
                            "Save draft"
                        )}
                    </Button>
                    <ConfirmActionAlertDialog
                        trigger={
                            <Button
                                variant="default"
                                className="h-11 px-5 font-display text-sm font-semibold"
                                disabled={locked || isPending || !submissionOpen}
                            >
                                {finalized ? (
                                    <span className="inline-flex items-center gap-2">
                                        <CheckIcon aria-hidden="true" className="size-4" />
                                        Finalized
                                    </span>
                                ) : (
                                    "Finalize submission"
                                )}
                            </Button>
                        }
                        title="Finalize submission?"
                        description="After finalizing, your team cannot edit this submission unless an organizer reopens it."
                        confirmLabel="Finalize submission"
                        pendingLabel="Finalizing..."
                        onConfirm={finalizeSubmission}
                    />
                </div>
            </form>
        </div>
    );
}
