"use client";

import { ChevronLeft, ChevronRight, Download, Maximize2, Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import { type KeyboardEvent as ReactKeyboardEvent, useCallback, useEffect, useRef, useState } from "react";
import {
    type GalleryPublicImageDTO,
    PUBLIC_GALLERY_PAGE_SIZE,
    type PublicGalleryPageResult,
} from "@/lib/contracts/gallery";
import type { Messages } from "@/lib/i18n/messages";

const themes = [
    { id: "launch", label: "Launch", swatch: "bg-orange-500", audioSrc: "/audio/kickoff-beat.mp3" },
    {
        id: "midnight",
        label: "Midnight",
        swatch: "bg-cyan-400",
        audioSrc: "/audio/orvien-electronic-corporate-612068.mp3",
    },
    {
        id: "afterhours",
        label: "Afterhours",
        swatch: "bg-violet-400",
        audioSrc: "/audio/atlasaudio-upbeat-corporate-636762.mp3",
    },
    {
        id: "victory",
        label: "Victory",
        swatch: "bg-amber-300",
        audioSrc: "/audio/331music-spirit-of-victory-595019.mp3",
    },
] as const;

type GalleryExperienceProps = {
    images: GalleryPublicImageDTO[];
    initialNextCursor: string | null;
    initialHasMore: boolean;
    isEnabled: boolean;
    copy: Messages["gallery"];
};

export function GalleryExperience({
    images,
    initialNextCursor,
    initialHasMore,
    isEnabled,
    copy,
}: GalleryExperienceProps) {
    const [galleryImages, setGalleryImages] = useState(() => images);
    const [nextCursor, setNextCursor] = useState(initialNextCursor);
    const [hasMore, setHasMore] = useState(initialHasMore);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [loadError, setLoadError] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
    const [themeIndex, setThemeIndex] = useState(0);
    const [audioOn, setAudioOn] = useState(false);
    const [autoScroll, setAutoScroll] = useState(false);
    const [footerVisible, setFooterVisible] = useState(false);
    const audioRef = useRef<HTMLAudioElement>(null);
    const closeButtonRef = useRef<HTMLButtonElement>(null);
    const dialogRef = useRef<HTMLDivElement>(null);
    const previouslyFocusedRef = useRef<HTMLElement | null>(null);
    const dialogWasOpenRef = useRef(false);
    const loadMoreRef = useRef<HTMLDivElement>(null);
    const theme = themes[themeIndex];
    const selectedImage = selectedIndex === null ? null : galleryImages[selectedIndex];

    function openImageLabel(index: number) {
        return copy.openImage.replace("{index}", String(index));
    }

    const loadMore = useCallback(async () => {
        if (!isEnabled || !hasMore || isLoadingMore) return;

        setIsLoadingMore(true);
        setLoadError(false);

        try {
            const params = new URLSearchParams({ limit: String(PUBLIC_GALLERY_PAGE_SIZE) });
            if (nextCursor) params.set("cursor", nextCursor);

            let resetImages = false;
            let response = await fetch(`/api/gallery?${params.toString()}`, { cache: "no-store" });
            if (response.status === 409) {
                resetImages = true;
                response = await fetch(
                    `/api/gallery?${new URLSearchParams({ limit: String(PUBLIC_GALLERY_PAGE_SIZE) }).toString()}`,
                    { cache: "no-store" },
                );
            }
            if (!response.ok) throw new Error("Gallery pagination request failed");

            const page = (await response.json()) as PublicGalleryPageResult;
            if (resetImages) {
                setGalleryImages(page.items);
            } else {
                setGalleryImages((currentImages) => {
                    const existingIds = new Set(currentImages.map((image) => image.id));
                    const newImages = page.items.filter((image) => !existingIds.has(image.id));
                    return [...currentImages, ...newImages];
                });
            }
            setNextCursor(page.nextCursor);
            setHasMore(page.hasMore);
        } catch {
            setLoadError(true);
            setAutoScroll(false);
        } finally {
            setIsLoadingMore(false);
        }
    }, [hasMore, isEnabled, isLoadingMore, nextCursor]);

    useEffect(() => {
        const sentinel = loadMoreRef.current;
        if (!sentinel || !isEnabled || !hasMore || loadError) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry?.isIntersecting) void loadMore();
            },
            { rootMargin: "800px 0px" },
        );
        observer.observe(sentinel);

        return () => observer.disconnect();
    }, [hasMore, isEnabled, loadError, loadMore]);

    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "F8") {
                event.preventDefault();
                setFooterVisible((visible) => !visible);
                return;
            }

            if (selectedIndex === null) return;
            if (event.key === "Escape") setSelectedIndex(null);
            if (event.key === "ArrowLeft")
                setSelectedIndex((index) => (index === null ? null : Math.max(0, index - 1)));
            if (event.key === "ArrowRight")
                setSelectedIndex((index) => (index === null ? null : Math.min(galleryImages.length - 1, index + 1)));
        }

        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [galleryImages.length, selectedIndex]);

    useEffect(() => {
        if (selectedIndex !== null) {
            dialogWasOpenRef.current = true;
            closeButtonRef.current?.focus();
            return;
        }

        if (!dialogWasOpenRef.current) return;
        dialogWasOpenRef.current = false;
        const previouslyFocused = previouslyFocusedRef.current;
        previouslyFocusedRef.current = null;
        requestAnimationFrame(() => previouslyFocused?.focus());
    }, [selectedIndex]);

    useEffect(() => {
        if (selectedIndex === null) return;

        const previousBodyOverflow = document.body.style.overflow;
        const previousDocumentOverflow = document.documentElement.style.overflow;
        document.body.style.overflow = "hidden";
        document.documentElement.style.overflow = "hidden";

        return () => {
            document.body.style.overflow = previousBodyOverflow;
            document.documentElement.style.overflow = previousDocumentOverflow;
        };
    }, [selectedIndex]);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;
        audio.src = theme.audioSrc;
        audio.load();
        if (audioOn) void audio.play().catch(() => setAudioOn(false));
    }, [audioOn, theme.audioSrc]);

    useEffect(() => {
        if (!autoScroll || selectedIndex !== null) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            setAutoScroll(false);
            return;
        }

        let animationFrame = 0;
        let lastTime = 0;
        const tick = (time: number) => {
            if (time - lastTime > 30) {
                window.scrollBy(0, 0.7);
                lastTime = time;
                if (
                    !hasMore &&
                    !isLoadingMore &&
                    window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
                ) {
                    setAutoScroll(false);
                    return;
                }
            }
            animationFrame = requestAnimationFrame(tick);
        };

        animationFrame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(animationFrame);
    }, [autoScroll, hasMore, isLoadingMore, selectedIndex]);

    function openImage(index: number) {
        const activeElement = document.activeElement;
        previouslyFocusedRef.current = activeElement instanceof HTMLElement ? activeElement : null;
        setAutoScroll(false);
        setSelectedIndex(index);
    }

    function trapDialogFocus(event: ReactKeyboardEvent<HTMLDivElement>) {
        if (event.key !== "Tab") return;

        const dialog = dialogRef.current;
        if (!dialog) return;

        const focusable = Array.from(
            dialog.querySelectorAll<HTMLElement>(
                'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
            ),
        );
        if (focusable.length === 0) {
            event.preventDefault();
            return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    }

    function moveSelection(direction: -1 | 1) {
        setSelectedIndex((index) => {
            if (index === null) return null;
            return Math.min(galleryImages.length - 1, Math.max(0, index + direction));
        });
    }

    return (
        <div
            data-gallery-theme={theme.id}
            className="min-h-full bg-[var(--gallery-surface)] text-[var(--gallery-ink)] transition-colors duration-500"
            onWheel={() => autoScroll && setAutoScroll(false)}
            onTouchStart={() => autoScroll && setAutoScroll(false)}
        >
            <div aria-hidden={selectedImage ? true : undefined} inert={selectedImage ? true : undefined}>
                <main className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
                    <header className="max-w-2xl border-l-4 border-[var(--gallery-accent)] pl-5 sm:pl-7">
                        <p className="font-display text-sm font-semibold tracking-wide text-[var(--gallery-accent)]">
                            KBU Hackathon 2026
                        </p>
                        <h1 className="mt-4 font-display text-[clamp(3rem,9vw,7.5rem)] font-bold leading-[0.88] tracking-[-0.06em]">
                            {copy.title}
                        </h1>
                        <p className="mt-6 max-w-md text-base leading-7 opacity-75 sm:text-lg">{copy.description}</p>
                    </header>

                    {!isEnabled || galleryImages.length === 0 ? (
                        <div className="mt-20 border-y border-[var(--gallery-ink)]/20 py-16 text-center">
                            <p className="font-display text-xl font-semibold">{copy.empty}</p>
                        </div>
                    ) : (
                        <>
                            <div className="mt-16 columns-1 gap-3 sm:columns-2 lg:columns-3">
                                {galleryImages.map((image, index) => {
                                    return (
                                        <button
                                            key={image.id}
                                            type="button"
                                            className="group relative mb-3 block w-full break-inside-avoid overflow-hidden bg-[var(--gallery-ink)] text-left align-top focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[var(--gallery-accent)]"
                                            onClick={() => openImage(index)}
                                            aria-label={openImageLabel(index + 1)}
                                        >
                                            {/* biome-ignore lint/performance/noImgElement: gallery images are stored on the configured public R2 origin */}
                                            <img
                                                src={image.imageUrl}
                                                alt={`Gallery artwork ${index + 1}`}
                                                loading={index === 0 ? "eager" : "lazy"}
                                                className="block h-auto w-full transition duration-700 ease-out group-hover:scale-[1.025]"
                                            />
                                            <span className="absolute inset-x-0 bottom-0 flex translate-y-full items-center justify-between bg-black/65 px-4 py-3 text-sm font-medium text-white transition-transform group-hover:translate-y-0 group-focus-visible:translate-y-0">
                                                <span>{openImageLabel(index + 1)}</span>
                                                <Maximize2 className="size-4" aria-hidden="true" />
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                            <div ref={loadMoreRef} className="flex min-h-12 justify-center" aria-live="polite">
                                {loadError && (
                                    <button
                                        type="button"
                                        onClick={() => void loadMore()}
                                        className="border border-[var(--gallery-ink)]/30 px-4 py-2 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gallery-accent)]"
                                    >
                                        {copy.loadMoreError}
                                    </button>
                                )}
                            </div>
                            <p className="sr-only" aria-live="polite">
                                {isLoadingMore ? copy.loadingMore : loadError ? copy.loadMoreError : ""}
                            </p>
                        </>
                    )}
                </main>

                <div
                    className={`fixed left-5 z-40 flex items-center gap-2 sm:left-8 ${footerVisible ? "bottom-[5.5rem]" : "bottom-5"}`}
                >
                    <button
                        type="button"
                        aria-controls="gallery-controls"
                        aria-pressed={footerVisible}
                        onClick={() => setFooterVisible((visible) => !visible)}
                        className="border border-[var(--gallery-ink)]/30 bg-[var(--gallery-surface)]/90 px-3 py-2 text-xs font-semibold shadow-sm backdrop-blur focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gallery-accent)]"
                    >
                        {copy.operatorControls}
                    </button>
                    <span className="text-xs opacity-45">{copy.pressF8}</span>
                </div>
                {/* biome-ignore lint/a11y/useMediaCaption: Gallery tracks are background music without spoken content. */}
                <audio ref={audioRef} loop preload="none" />

                {footerVisible && (
                    <footer
                        id="gallery-controls"
                        className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--gallery-ink)]/20 bg-[var(--gallery-surface)]/95 px-4 py-3 text-[var(--gallery-ink)] shadow-[0_-10px_30px_rgba(0,0,0,0.12)] backdrop-blur sm:px-8"
                    >
                        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="mr-1 text-xs font-semibold opacity-65">{copy.theme}</span>
                                {themes.map((option, index) => (
                                    <button
                                        key={option.id}
                                        type="button"
                                        aria-pressed={themeIndex === index}
                                        onClick={() => setThemeIndex(index)}
                                        className={`inline-flex min-h-10 items-center gap-2 border border-[var(--gallery-ink)]/25 px-3 text-xs font-semibold transition-colors hover:bg-[var(--gallery-ink)]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gallery-accent)] ${themeIndex === index ? "bg-[var(--gallery-ink)] text-[var(--gallery-surface)]" : ""}`}
                                    >
                                        <span className={`size-2.5 rounded-full ${option.swatch}`} aria-hidden="true" />
                                        {option.label}
                                    </button>
                                ))}
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    aria-pressed={audioOn}
                                    onClick={() => {
                                        const next = !audioOn;
                                        setAudioOn(next);
                                        if (!next) audioRef.current?.pause();
                                    }}
                                    className="inline-flex min-h-10 items-center gap-2 border border-[var(--gallery-ink)]/25 px-3 text-xs font-semibold hover:bg-[var(--gallery-ink)]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gallery-accent)]"
                                >
                                    {audioOn ? (
                                        <Volume2 className="size-4" aria-hidden="true" />
                                    ) : (
                                        <VolumeX className="size-4" aria-hidden="true" />
                                    )}
                                    {audioOn ? copy.audioOn : copy.audioOff}
                                </button>
                                <button
                                    type="button"
                                    aria-pressed={autoScroll}
                                    onClick={() => setAutoScroll((enabled) => !enabled)}
                                    className="inline-flex min-h-10 items-center gap-2 border border-[var(--gallery-ink)]/25 px-3 text-xs font-semibold hover:bg-[var(--gallery-ink)]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gallery-accent)]"
                                >
                                    {autoScroll ? (
                                        <Pause className="size-4" aria-hidden="true" />
                                    ) : (
                                        <Play className="size-4" aria-hidden="true" />
                                    )}
                                    {autoScroll ? copy.autoScrollOn : copy.autoScrollOff}
                                </button>
                            </div>
                        </div>
                    </footer>
                )}
            </div>

            {selectedImage && selectedIndex !== null && (
                <div
                    ref={dialogRef}
                    className="fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-[#171310]/95 p-4 touch-none sm:p-8"
                    role="dialog"
                    aria-modal="true"
                    aria-label={openImageLabel(selectedIndex + 1)}
                    onKeyDown={trapDialogFocus}
                >
                    <div className="relative flex max-h-full max-w-6xl items-center justify-center">
                        {/* biome-ignore lint/performance/noImgElement: the fullscreen viewer uses the public R2 image directly */}
                        <img
                            src={selectedImage.imageUrl}
                            alt={`Gallery artwork ${selectedIndex + 1}`}
                            className="max-h-[calc(100dvh-2rem)] max-w-[calc(100vw-2rem)] object-contain sm:max-h-[calc(100dvh-4rem)] sm:max-w-[calc(100vw-8rem)]"
                        />
                        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-black/70 p-3 text-white sm:bottom-4 sm:left-4 sm:right-4">
                            <span className="text-xs opacity-75">
                                {selectedIndex + 1} / {galleryImages.length}
                            </span>
                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    onClick={() => moveSelection(-1)}
                                    disabled={selectedIndex === 0}
                                    aria-label={copy.previous}
                                    className="flex size-10 items-center justify-center hover:bg-white/15 disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                                >
                                    <ChevronLeft className="size-5" aria-hidden="true" />
                                </button>
                                <a
                                    href={`/api/gallery/${selectedImage.id}/download`}
                                    download
                                    className="flex min-h-10 items-center gap-2 px-3 text-xs font-semibold hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                                >
                                    <Download className="size-4" aria-hidden="true" />
                                    {copy.download}
                                </a>
                                <button
                                    type="button"
                                    onClick={() => moveSelection(1)}
                                    disabled={selectedIndex === galleryImages.length - 1}
                                    aria-label={copy.next}
                                    className="flex size-10 items-center justify-center hover:bg-white/15 disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                                >
                                    <ChevronRight className="size-5" aria-hidden="true" />
                                </button>
                            </div>
                        </div>
                        <button
                            ref={closeButtonRef}
                            type="button"
                            onClick={() => setSelectedIndex(null)}
                            aria-label={copy.close}
                            className="absolute right-2 top-2 flex size-10 items-center justify-center bg-black/70 text-white hover:bg-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:-right-12 sm:top-0 sm:bg-transparent"
                        >
                            <X className="size-5" aria-hidden="true" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
