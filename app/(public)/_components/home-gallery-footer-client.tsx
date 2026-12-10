"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Messages } from "@/lib/i18n/messages";

export function HomeGalleryFooterClient({ copy }: { copy: Messages["home"] }) {
    const [visible, setVisible] = useState(true);

    useEffect(() => {
        const updateVisibility = () => {
            const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
            setVisible(!atBottom);
        };

        updateVisibility();
        window.addEventListener("scroll", updateVisibility, { passive: true });
        window.addEventListener("resize", updateVisibility);
        return () => {
            window.removeEventListener("scroll", updateVisibility);
            window.removeEventListener("resize", updateVisibility);
        };
    }, []);

    if (!visible) return null;

    return (
        <div
            data-home-gallery-footer
            className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-foreground bg-primary text-primary-foreground shadow-[0_-8px_20px_rgba(0,0,0,0.12)]"
        >
            <Link
                href="/gallery"
                className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-5 py-3 font-display text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-primary sm:px-8"
            >
                <span>{copy.galleryTitle}</span>
                <span className="flex shrink-0 items-center gap-2 text-xs sm:text-sm">
                    {copy.galleryLink}
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                </span>
            </Link>
        </div>
    );
}
