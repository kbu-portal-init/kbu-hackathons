"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import Image from "next/image";
import { useState, useTransition } from "react";
import { deleteJudge, saveJudge } from "@/actions/management/judges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { JudgeDTO } from "@/lib/contracts/judges";

export function JudgeManagement({ judges: initial }: { judges: JudgeDTO[] }) {
    const [judges, setJudges] = useState(initial);
    const [editing, setEditing] = useState<JudgeDTO | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [actionError, setActionError] = useState("");
    const [pending, startTransition] = useTransition();
    function remove(id: string) {
        if (!window.confirm("Delete this judge?")) return;
        startTransition(async () => {
            const result = await deleteJudge(id);
            if (result.ok) {
                setActionError("");
                setJudges((items) => items.filter((judge) => judge.id !== id));
            } else {
                setActionError(result.error.message);
            }
        });
    }
    return (
        <div className="space-y-6">
            <div className="flex flex-wrap gap-3">
                <Button
                    onClick={() => {
                        setEditing(null);
                        setShowForm(true);
                    }}
                >
                    <Plus /> Add judge
                </Button>
                <Button
                    nativeButton={false}
                    variant="outline"
                    render={<a href="/meet-the-judges" target="_blank" rel="noreferrer" />}
                >
                    Open presentation
                </Button>
            </div>
            {actionError ? (
                <p role="alert" className="text-sm text-destructive">
                    {actionError}
                </p>
            ) : null}
            {showForm ? (
                <JudgeForm
                    key={editing?.id ?? "new"}
                    judge={editing}
                    pending={pending}
                    onCancel={() => setShowForm(false)}
                    onSaved={(judge) => {
                        setJudges((items) =>
                            editing ? items.map((item) => (item.id === judge.id ? judge : item)) : [...items, judge],
                        );
                        setShowForm(false);
                    }}
                />
            ) : null}
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {judges.map((judge) => (
                    <article key={judge.id} className="border-2 border-border bg-card p-4">
                        <div className="flex gap-4">
                            {judge.imageUrl ? (
                                <Image
                                    src={judge.imageUrl}
                                    alt=""
                                    width={80}
                                    height={80}
                                    unoptimized
                                    className="size-20 object-cover"
                                />
                            ) : (
                                <div className="flex size-20 items-center justify-center bg-primary text-3xl font-display text-primary-foreground">
                                    {judge.name.charAt(0)}
                                </div>
                            )}
                            <div>
                                <h2 className="font-display text-xl font-bold">{judge.name}</h2>
                                <p className="text-sm text-muted-foreground">{judge.position}</p>
                                <p className="text-sm">{judge.organization}</p>
                            </div>
                        </div>
                        <div className="mt-4 flex gap-2">
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                    setEditing(judge);
                                    setShowForm(true);
                                }}
                            >
                                <Pencil /> Edit
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => remove(judge.id)} disabled={pending}>
                                <Trash2 /> Delete
                            </Button>
                        </div>
                    </article>
                ))}
            </div>
            {judges.length === 0 ? (
                <p className="border-2 border-dashed border-border p-12 text-center text-muted-foreground">
                    No judges yet. Add the first judge for the presentation.
                </p>
            ) : null}
        </div>
    );
}

function JudgeForm({
    judge,
    pending,
    onCancel,
    onSaved,
}: {
    judge: JudgeDTO | null;
    pending: boolean;
    onCancel: () => void;
    onSaved: (judge: JudgeDTO) => void;
}) {
    const [formPending, startTransition] = useTransition();
    const [values, setValues] = useState({
        name: judge?.name ?? "",
        position: judge?.position ?? "",
        organization: judge?.organization ?? "",
        imageUrl: judge?.imageUrl ?? "",
    });
    const [error, setError] = useState("");
    return (
        <form
            className="border-2 border-primary bg-accent/20 p-5"
            onSubmit={(event) => {
                event.preventDefault();
                setError("");
                startTransition(async () => {
                    try {
                        const result = await saveJudge(values, judge?.id);
                        if (result.ok) onSaved(result.data);
                        else setError(result.error.message);
                    } catch {
                        setError("Unable to save this judge. Please try again.");
                    }
                });
            }}
        >
            <div className="grid gap-4 sm:grid-cols-2">
                <Input
                    aria-label="Judge name"
                    placeholder="Name"
                    value={values.name}
                    onChange={(e) => setValues({ ...values, name: e.target.value })}
                />
                <Input
                    aria-label="Position"
                    placeholder="Position / occupation"
                    value={values.position}
                    onChange={(e) => setValues({ ...values, position: e.target.value })}
                />
                <Input
                    aria-label="Company or institution"
                    placeholder="Company / institution"
                    value={values.organization}
                    onChange={(e) => setValues({ ...values, organization: e.target.value })}
                />
                <Input
                    aria-label="Image URL"
                    placeholder="Image URL (optional)"
                    type="url"
                    value={values.imageUrl}
                    onChange={(e) => setValues({ ...values, imageUrl: e.target.value })}
                />
            </div>
            {values.imageUrl ? (
                <p className="mt-3 text-sm text-muted-foreground">The image will be loaded from this URL.</p>
            ) : null}
            {error ? (
                <p role="alert" className="mt-3 text-sm text-destructive">
                    {error}
                </p>
            ) : null}
            <div className="mt-4 flex gap-2">
                <Button type="submit" disabled={pending || formPending}>
                    {pending || formPending ? "Saving..." : "Save judge"}
                </Button>
                <Button type="button" variant="outline" onClick={onCancel}>
                    Cancel
                </Button>
            </div>
        </form>
    );
}
