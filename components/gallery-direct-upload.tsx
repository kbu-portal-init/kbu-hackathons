"use client";

import { cn } from "cn";
import { CheckCircle2, ImagePlus, LoaderCircle, Trash2, UploadCloud, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    GALLERY_UPLOAD_BATCH_SIZE,
    GALLERY_UPLOAD_CONTENT_TYPE,
    type GalleryUploadCategory,
} from "@/lib/contracts/gallery-upload";
import { MAX_IMAGE_SIZE } from "@/lib/contracts/storage";

const MAX_IMAGE_DIMENSION = 1600;
const WEBP_QUALITY = 0.82;
const UPLOAD_CONCURRENCY = 3;
const DIRECT_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

type QueueStatus = "queued" | "optimizing" | "uploading" | "finalizing" | "done" | "error";

type QueueItem = {
    id: string;
    source: File;
    previewUrl: string;
    status: QueueStatus;
    progress: number;
    uploadedKey?: string;
    error?: string;
};

type PreparedUpload = {
    id: string;
    file: File;
    key: string;
    uploadUrl: string;
    contentType: typeof GALLERY_UPLOAD_CONTENT_TYPE;
};

type PresignResponse = {
    uploads: Array<{
        key: string;
        uploadUrl: string;
        contentType: typeof GALLERY_UPLOAD_CONTENT_TYPE;
    }>;
};

type FinalizeResponse = {
    results: Array<{
        key: string;
        ok: boolean;
        error?: string;
    }>;
};

type GalleryDirectUploadProps = {
    category: GalleryUploadCategory;
    label: string;
    hint: string;
    inputId: string;
    onUploadComplete: (count: number) => void | Promise<void>;
    successMessage: string;
    className?: string;
};

function optimizeImage(file: File): Promise<File> {
    return new Promise((resolve, reject) => {
        if (!DIRECT_IMAGE_TYPES.includes(file.type as (typeof DIRECT_IMAGE_TYPES)[number])) {
            reject(new Error("Use a JPG, PNG, or WEBP image."));
            return;
        }

        if (file.size > MAX_IMAGE_SIZE) {
            reject(new Error("Each source image must be 5 MB or smaller."));
            return;
        }

        const finish = (source: CanvasImageSource, width: number, height: number, close?: () => void) => {
            const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(width, height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(width * scale));
            canvas.height = Math.max(1, Math.round(height * scale));

            const context = canvas.getContext("2d");
            if (!context) {
                close?.();
                reject(new Error("Your browser could not prepare this image."));
                return;
            }

            context.drawImage(source, 0, 0, canvas.width, canvas.height);
            canvas.toBlob(
                (blob) => {
                    close?.();
                    if (!blob) {
                        reject(new Error("Your browser could not convert this image."));
                        return;
                    }

                    const baseName = file.name.replace(/\.[^/.]+$/, "") || "gallery-image";
                    resolve(new File([blob], `${baseName}.webp`, { type: GALLERY_UPLOAD_CONTENT_TYPE }));
                },
                GALLERY_UPLOAD_CONTENT_TYPE,
                WEBP_QUALITY,
            );
        };

        if (typeof createImageBitmap === "function") {
            createImageBitmap(file, { imageOrientation: "from-image" })
                .then((bitmap) => finish(bitmap, bitmap.width, bitmap.height, () => bitmap.close()))
                .catch(() => reject(new Error("This image could not be read.")));
            return;
        }

        const url = URL.createObjectURL(file);
        const image = new Image();
        image.onload = () => {
            URL.revokeObjectURL(url);
            finish(image, image.naturalWidth, image.naturalHeight);
        };
        image.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error("This image could not be read."));
        };
        image.src = url;
    });
}

function uploadToR2(upload: PreparedUpload, onProgress: (progress: number) => void): Promise<void> {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("PUT", upload.uploadUrl);
        xhr.setRequestHeader("Content-Type", upload.contentType);
        xhr.upload.onprogress = (event) => {
            if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
        };
        xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
                resolve();
            } else {
                reject(new Error(`R2 upload failed (${xhr.status})`));
            }
        };
        xhr.onerror = () => reject(new Error("The direct upload connection failed."));
        xhr.onabort = () => reject(new Error("The upload was cancelled."));
        xhr.send(upload.file);
    });
}

export function GalleryDirectUpload({
    category,
    label,
    hint,
    inputId,
    onUploadComplete,
    successMessage,
    className,
}: GalleryDirectUploadProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const itemsRef = useRef<QueueItem[]>([]);
    const [items, setItems] = useState<QueueItem[]>([]);
    const [isBusy, setIsBusy] = useState(false);

    useEffect(() => {
        itemsRef.current = items;
    }, [items]);

    useEffect(() => {
        return () => {
            for (const item of itemsRef.current) URL.revokeObjectURL(item.previewUrl);
        };
    }, []);

    const updateItem = useCallback((id: string, update: Partial<QueueItem>) => {
        setItems((current) => current.map((item) => (item.id === id ? { ...item, ...update } : item)));
    }, []);

    const handleSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(event.target.files ?? []);
        const remaining = Math.max(0, GALLERY_UPLOAD_BATCH_SIZE - items.length);
        const selected = files.slice(0, remaining);

        if (files.length > selected.length) {
            toast.error(`You can upload up to ${GALLERY_UPLOAD_BATCH_SIZE} images at once.`);
        }

        setItems((current) => [
            ...current,
            ...selected.map((source) => ({
                id: crypto.randomUUID(),
                source,
                previewUrl: URL.createObjectURL(source),
                status: "queued" as const,
                progress: 0,
            })),
        ]);
        event.target.value = "";
    };

    const removeItem = (id: string) => {
        setItems((current) => {
            const item = current.find((candidate) => candidate.id === id);
            if (item) URL.revokeObjectURL(item.previewUrl);
            return current.filter((candidate) => candidate.id !== id);
        });
    };

    const startUpload = async () => {
        if (isBusy) return;

        const queued = items.filter((item) => item.status === "queued" || item.status === "error");
        if (queued.length === 0) return;

        setIsBusy(true);
        const reusable: PreparedUpload[] = queued
            .filter((item) => item.uploadedKey)
            .map((item) => ({
                id: item.id,
                file: item.source,
                key: item.uploadedKey ?? "",
                uploadUrl: "",
                contentType: GALLERY_UPLOAD_CONTENT_TYPE,
            }));
        const prepared: PreparedUpload[] = [...reusable];
        const uploaded: PreparedUpload[] = [...reusable];
        const newItems = queued.filter((item) => !item.uploadedKey);

        await Promise.all(
            newItems.map(async (item) => {
                updateItem(item.id, { status: "optimizing", progress: 0, error: undefined });
                try {
                    const optimized = await optimizeImage(item.source);
                    prepared.push({
                        id: item.id,
                        file: optimized,
                        key: "",
                        uploadUrl: "",
                        contentType: GALLERY_UPLOAD_CONTENT_TYPE,
                    });
                } catch (error) {
                    updateItem(item.id, {
                        status: "error",
                        error: error instanceof Error ? error.message : "Could not prepare this image.",
                    });
                }
            }),
        );

        if (prepared.length === 0) {
            setIsBusy(false);
            return;
        }

        try {
            const needsUpload = prepared.filter((item) => !item.key);
            const signedUploads: PreparedUpload[] = [];
            if (needsUpload.length > 0) {
                const presignResponse = await fetch("/api/upload/presign", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        category,
                        files: needsUpload.map((item) => ({
                            contentType: item.file.type,
                            size: item.file.size,
                        })),
                    }),
                });
                const presignBody = (await presignResponse.json()) as Partial<PresignResponse> & { error?: string };
                if (!presignResponse.ok || !presignBody.uploads || presignBody.uploads.length !== needsUpload.length) {
                    throw new Error(presignBody.error || "Could not prepare the gallery uploads.");
                }

                signedUploads.push(
                    ...needsUpload.map((item, index) => ({
                        ...item,
                        key: presignBody.uploads?.[index]?.key ?? "",
                        uploadUrl: presignBody.uploads?.[index]?.uploadUrl ?? "",
                        contentType: GALLERY_UPLOAD_CONTENT_TYPE,
                    })),
                );
            }

            for (const item of reusable) updateItem(item.id, { status: "finalizing", progress: 100, error: undefined });
            let nextIndex = 0;

            const worker = async () => {
                while (nextIndex < signedUploads.length) {
                    const index = nextIndex++;
                    const upload = signedUploads[index];
                    if (!upload?.key || !upload.uploadUrl) continue;

                    updateItem(upload.id, { status: "uploading", progress: 0 });
                    try {
                        await uploadToR2(upload, (progress) => updateItem(upload.id, { progress }));
                        uploaded.push(upload);
                        updateItem(upload.id, { status: "finalizing", progress: 100, uploadedKey: upload.key });
                    } catch (error) {
                        updateItem(upload.id, {
                            status: "error",
                            error: error instanceof Error ? error.message : "Upload failed.",
                        });
                    }
                }
            };

            await Promise.all(
                Array.from({ length: Math.min(UPLOAD_CONCURRENCY, signedUploads.length) }, () => worker()),
            );

            if (uploaded.length === 0) throw new Error("None of the images could be uploaded.");

            const finalizeResponse = await fetch("/api/upload/gallery/finalize", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ category, keys: uploaded.map((item) => item.key) }),
            });
            const finalizeBody = (await finalizeResponse.json()) as Partial<FinalizeResponse> & { error?: string };
            if (!finalizeResponse.ok || !finalizeBody.results) {
                throw new Error(finalizeBody.error || "Could not save the gallery images.");
            }

            const uploadedByKey = new Map(uploaded.map((item) => [item.key, item]));
            let succeeded = 0;
            for (const result of finalizeBody.results) {
                const item = uploadedByKey.get(result.key);
                if (!item) continue;
                if (result.ok) {
                    succeeded += 1;
                    updateItem(item.id, { status: "done", progress: 100, uploadedKey: undefined });
                } else {
                    updateItem(item.id, { status: "error", error: result.error || "Could not save this image." });
                }
            }

            if (succeeded > 0) {
                toast.success(`${succeeded} ${succeeded === 1 ? "image" : "images"} ${successMessage}`);
                await onUploadComplete(succeeded);
            }

            const failed = uploaded.length - succeeded;
            if (failed > 0) toast.error(`${failed} ${failed === 1 ? "image" : "images"} could not be saved.`);
        } catch (error) {
            const message = error instanceof Error ? error.message : "Gallery upload failed.";
            const affected = uploaded.length > 0 ? uploaded : prepared;
            for (const item of affected) {
                updateItem(item.id, { status: "error", error: message });
            }
            toast.error(message);
        } finally {
            setIsBusy(false);
        }
    };

    const queuedCount = useMemo(
        () => items.filter((item) => item.status === "queued" || item.status === "error").length,
        [items],
    );

    return (
        <div className={cn("w-full space-y-4", className)}>
            <Input
                ref={inputRef}
                id={inputId}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleSelect}
                disabled={isBusy || items.length >= GALLERY_UPLOAD_BATCH_SIZE}
                className="hidden"
            />
            <div className="flex flex-wrap items-center gap-3">
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => inputRef.current?.click()}
                    disabled={isBusy || items.length >= GALLERY_UPLOAD_BATCH_SIZE}
                >
                    <ImagePlus data-icon="inline-start" />
                    {label}
                </Button>
                <span className="text-xs text-muted-foreground">{hint}</span>
            </div>

            {items.length > 0 && (
                <div className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {items.map((item) => (
                            <div key={item.id} className="flex gap-3 border-2 border-border bg-background p-2">
                                {/* biome-ignore lint/performance/noImgElement: blob URL is a temporary local preview */}
                                <img
                                    src={item.previewUrl}
                                    alt={item.source.name}
                                    className="size-16 shrink-0 object-cover"
                                />
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-start justify-between gap-2">
                                        <p className="truncate text-xs font-semibold">{item.source.name}</p>
                                        {!isBusy && item.status !== "done" && (
                                            <button
                                                type="button"
                                                className="text-muted-foreground hover:text-foreground"
                                                onClick={() => removeItem(item.id)}
                                                aria-label={`Remove ${item.source.name}`}
                                            >
                                                <X className="size-4" />
                                            </button>
                                        )}
                                    </div>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        {item.status === "queued" && "Ready to upload"}
                                        {item.status === "optimizing" && "Preparing image…"}
                                        {item.status === "uploading" && `Uploading ${item.progress}%`}
                                        {item.status === "finalizing" && "Saving request…"}
                                        {item.status === "done" && "Submitted for review"}
                                        {item.status === "error" && item.error}
                                    </p>
                                    {(item.status === "uploading" || item.status === "finalizing") && (
                                        <div className="mt-2 h-1.5 overflow-hidden bg-secondary">
                                            <div
                                                className="h-full bg-primary transition-[width] duration-200"
                                                style={{ width: `${item.progress}%` }}
                                            />
                                        </div>
                                    )}
                                    {item.status === "done" && <CheckCircle2 className="mt-2 size-4 text-primary" />}
                                </div>
                            </div>
                        ))}
                    </div>

                    {queuedCount > 0 && (
                        <Button type="button" variant="brand" onClick={() => void startUpload()} disabled={isBusy}>
                            {isBusy ? (
                                <LoaderCircle className="animate-spin" data-icon="inline-start" />
                            ) : (
                                <UploadCloud data-icon="inline-start" />
                            )}
                            {isBusy ? "Uploading…" : `Upload ${queuedCount} ${queuedCount === 1 ? "image" : "images"}`}
                        </Button>
                    )}

                    {items.some((item) => item.status === "done") && !isBusy && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                                setItems((current) => {
                                    for (const item of current) {
                                        if (item.status === "done") URL.revokeObjectURL(item.previewUrl);
                                    }
                                    return current.filter((item) => item.status !== "done");
                                })
                            }
                        >
                            <Trash2 data-icon="inline-start" />
                            Clear completed
                        </Button>
                    )}
                </div>
            )}
        </div>
    );
}
