"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import Image from "next/image";
import { useState, useTransition } from "react";
import {
    deleteCreditCategory,
    deleteCreditMember,
    saveCreditCategory,
    saveCreditMember,
} from "@/actions/management/credits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CreditCategoryDTO, CreditMemberDTO } from "@/lib/contracts/credits";

type CategoryForm = { name: string };
type MemberForm = { name: string; role: string; imageUrl: string };

const emptyCategory: CategoryForm = { name: "" };
const emptyMember: MemberForm = { name: "", role: "", imageUrl: "" };

export function CreditsManagement({ categories: initial }: { categories: CreditCategoryDTO[] }) {
    const [categories, setCategories] = useState(initial);
    const [showCategoryForm, setShowCategoryForm] = useState(false);
    const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
    const [categoryForm, setCategoryForm] = useState<CategoryForm>(emptyCategory);
    const [memberCategoryId, setMemberCategoryId] = useState<string | null>(null);
    const [editingMember, setEditingMember] = useState<CreditMemberDTO | null>(null);
    const [memberForm, setMemberForm] = useState<MemberForm>(emptyMember);
    const [error, setError] = useState("");
    const [pending, startTransition] = useTransition();

    function openNewCategory() {
        setEditingCategoryId(null);
        setCategoryForm(emptyCategory);
        setShowCategoryForm(true);
        setError("");
    }

    function openEditCategory(category: CreditCategoryDTO) {
        setEditingCategoryId(category.id);
        setCategoryForm({ name: category.name });
        setShowCategoryForm(true);
        setError("");
    }

    function openNewMember(categoryId: string) {
        setMemberCategoryId(categoryId);
        setEditingMember(null);
        setMemberForm(emptyMember);
        setError("");
    }

    function openEditMember(member: CreditMemberDTO) {
        setMemberCategoryId(member.categoryId);
        setEditingMember(member);
        setMemberForm({ name: member.name, role: member.role ?? "", imageUrl: member.imageUrl ?? "" });
        setError("");
    }

    function saveCategory() {
        startTransition(async () => {
            const result = await saveCreditCategory(categoryForm, editingCategoryId ?? undefined);
            if (!result.ok) {
                setError(result.error.message);
                return;
            }
            setCategories((items) =>
                editingCategoryId
                    ? items.map((item) => (item.id === result.data.id ? result.data : item))
                    : [...items, result.data],
            );
            setShowCategoryForm(false);
            setEditingCategoryId(null);
            setCategoryForm(emptyCategory);
            setError("");
        });
    }

    function removeCategory(id: string) {
        if (!window.confirm("Delete this category and all its members?")) return;
        startTransition(async () => {
            const result = await deleteCreditCategory(id);
            if (!result.ok) {
                setError(result.error.message);
                return;
            }
            setCategories((items) => items.filter((item) => item.id !== id));
            setError("");
        });
    }

    function saveMember() {
        if (!memberCategoryId) return;
        startTransition(async () => {
            const result = await saveCreditMember(
                { categoryId: memberCategoryId, ...memberForm },
                editingMember?.id,
            );
            if (!result.ok) {
                setError(result.error.message);
                return;
            }
            setCategories((items) =>
                items.map((category) => {
                    if (category.id !== result.data.categoryId) return category;
                    const exists = category.members.some((member) => member.id === result.data.id);
                    return {
                        ...category,
                        members: exists
                            ? category.members.map((member) => (member.id === result.data.id ? result.data : member))
                            : [...category.members, result.data],
                    };
                }),
            );
            setMemberCategoryId(null);
            setEditingMember(null);
            setMemberForm(emptyMember);
            setError("");
        });
    }

    function removeMember(categoryId: string, id: string) {
        if (!window.confirm("Delete this member?")) return;
        startTransition(async () => {
            const result = await deleteCreditMember(id);
            if (!result.ok) {
                setError(result.error.message);
                return;
            }
            setCategories((items) =>
                items.map((category) =>
                    category.id === categoryId
                        ? { ...category, members: category.members.filter((member) => member.id !== id) }
                        : category,
                ),
            );
            setError("");
        });
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap gap-3">
                <Button onClick={openNewCategory}>
                    <Plus /> Add category
                </Button>
                <Button
                    nativeButton={false}
                    variant="outline"
                    render={<a href="/credits" target="_blank" rel="noreferrer" />}
                >
                    Open credits page
                </Button>
            </div>

            {error ? (
                <p role="alert" className="text-sm text-destructive">
                    {error}
                </p>
            ) : null}

            {showCategoryForm ? (
                <form
                    className="border-2 border-primary bg-accent/20 p-5"
                    onSubmit={(event) => {
                        event.preventDefault();
                        saveCategory();
                    }}
                >
                    <p className="mb-4 font-display text-sm font-semibold text-foreground">
                        {editingCategoryId ? "Edit category" : "New category"}
                    </p>
                    <Input
                        aria-label="Category name"
                        placeholder="Category name"
                        value={categoryForm.name}
                        onChange={(event) => setCategoryForm({ name: event.target.value })}
                    />
                    <div className="mt-4 flex gap-2">
                        <Button type="submit" disabled={pending}>
                            {pending ? "Saving..." : "Save category"}
                        </Button>
                        <Button type="button" variant="outline" onClick={() => setShowCategoryForm(false)}>
                            Cancel
                        </Button>
                    </div>
                </form>
            ) : null}

            <div className="space-y-5">
                {categories.map((category) => (
                    <section key={category.id} className="border-2 border-border bg-card p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-border/15 pb-4">
                            <div>
                                <p className="font-display text-xs font-semibold text-primary">Category</p>
                                <h2 className="mt-1 font-display text-2xl font-bold text-foreground">{category.name}</h2>
                                <p className="mt-1 text-sm text-muted-foreground">{category.members.length} member(s)</p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <Button size="sm" variant="outline" onClick={() => openNewMember(category.id)}>
                                    <Plus /> Add member
                                </Button>
                                <Button size="sm" variant="outline" onClick={() => openEditCategory(category)}>
                                    <Pencil /> Edit
                                </Button>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    disabled={pending}
                                    onClick={() => removeCategory(category.id)}
                                >
                                    <Trash2 /> Delete
                                </Button>
                            </div>
                        </div>

                        {memberCategoryId === category.id ? (
                            <form
                                className="mt-4 border-2 border-primary bg-accent/20 p-4"
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    saveMember();
                                }}
                            >
                                <p className="mb-3 font-display text-sm font-semibold text-foreground">
                                    {editingMember ? "Edit member" : "New member"}
                                </p>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <Input
                                        aria-label="Member name"
                                        placeholder="Name"
                                        value={memberForm.name}
                                        onChange={(event) => setMemberForm({ ...memberForm, name: event.target.value })}
                                    />
                                    <Input
                                        aria-label="Member role"
                                        placeholder="Role / title (optional)"
                                        value={memberForm.role}
                                        onChange={(event) => setMemberForm({ ...memberForm, role: event.target.value })}
                                    />
                                    <Input
                                        aria-label="Member image URL"
                                        placeholder="Image URL (optional)"
                                        type="url"
                                        value={memberForm.imageUrl}
                                        onChange={(event) =>
                                            setMemberForm({ ...memberForm, imageUrl: event.target.value })
                                        }
                                    />
                                </div>
                                <div className="mt-4 flex gap-2">
                                    <Button type="submit" disabled={pending}>
                                        {pending ? "Saving..." : "Save member"}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => {
                                            setMemberCategoryId(null);
                                            setEditingMember(null);
                                            setMemberForm(emptyMember);
                                        }}
                                    >
                                        Cancel
                                    </Button>
                                </div>
                            </form>
                        ) : null}

                        <div className="mt-4 grid gap-3 md:grid-cols-2">
                            {category.members.map((member) => (
                                <article key={member.id} className="flex gap-4 border-2 border-border/15 bg-background p-4">
                                    {member.imageUrl ? (
                                        <Image
                                            src={member.imageUrl}
                                            alt=""
                                            width={64}
                                            height={64}
                                            unoptimized
                                            className="size-16 border-2 border-border object-cover"
                                        />
                                    ) : (
                                        <div className="flex size-16 items-center justify-center border-2 border-border bg-primary font-display text-2xl font-bold text-primary-foreground">
                                            {member.name.charAt(0) || "?"}
                                        </div>
                                    )}
                                    <div className="min-w-0 flex-1">
                                        <p className="font-display text-lg font-bold text-foreground">{member.name}</p>
                                        {member.role ? <p className="text-sm text-muted-foreground">{member.role}</p> : null}
                                        <div className="mt-3 flex gap-2">
                                            <Button size="sm" variant="outline" onClick={() => openEditMember(member)}>
                                                <Pencil /> Edit
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                disabled={pending}
                                                onClick={() => removeMember(category.id, member.id)}
                                            >
                                                <Trash2 /> Delete
                                            </Button>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>

                        {category.members.length === 0 ? (
                            <p className="mt-4 border-2 border-dashed border-border/30 p-6 text-center text-sm text-muted-foreground">
                                No members in this category yet.
                            </p>
                        ) : null}
                    </section>
                ))}
            </div>

            {categories.length === 0 ? (
                <p className="border-2 border-dashed border-border p-12 text-center text-muted-foreground">
                    No credit categories yet. Add the first category to start building the credits page.
                </p>
            ) : null}
        </div>
    );
}
