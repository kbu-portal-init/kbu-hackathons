"use client";

import { cn } from "cn";
import { Check, Copy, ExternalLink, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
    Popover,
    PopoverContent,
    PopoverDescription,
    PopoverHeader,
    PopoverTitle,
    PopoverTrigger,
} from "@/components/ui/popover";

type ShareButtonProps = {
    title: string;
    text?: string;
    url?: string;
    className?: string;
    disabled?: boolean;
};

function isMobileDevice() {
    return typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

export function ShareButton({ title, text = title, url, className, disabled = false }: ShareButtonProps) {
    const [copied, setCopied] = useState(false);
    const [canUseNativeShare, setCanUseNativeShare] = useState(false);
    const [isPopoverOpen, setIsPopoverOpen] = useState(false);

    useEffect(() => {
        setCanUseNativeShare(isMobileDevice() && "share" in navigator && typeof navigator.share === "function");
    }, []);

    useEffect(() => {
        if (disabled) setIsPopoverOpen(false);
    }, [disabled]);

    async function copyLink() {
        const shareUrl = url ?? window.location.href;
        if (!navigator.clipboard) throw new Error("Clipboard is unavailable");
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        toast.success("Link copied");
        window.setTimeout(() => setCopied(false), 2000);
    }

    async function handleShare() {
        try {
            const shareUrl = url ?? window.location.href;

            if (isMobileDevice() && navigator.share) {
                await navigator.share({ title, text, url: shareUrl });
                return;
            }

            await copyLink();
        } catch (error) {
            if (error instanceof DOMException && error.name === "AbortError") {
                return;
            }

            toast.error("Unable to share link");
        }
    }

    async function handleCopy() {
        try {
            await copyLink();
        } catch {
            toast.error("Unable to copy link");
        }
    }

    const trigger = (
        <Button
            variant="outline"
            size="lg"
            type="button"
            disabled={disabled}
            className={cn(
                "border-2 border-border bg-transparent font-display text-sm font-semibold text-accent-foreground hover:border-border! hover:bg-accent! hover:text-accent-foreground! focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                className,
            )}
        >
            <Share2 data-icon="inline-start" />
            Share
        </Button>
    );

    if (canUseNativeShare) {
        return (
            <Button
                variant="outline"
                size="lg"
                type="button"
                disabled={disabled}
                onClick={handleShare}
                className={cn(
                    "border-2 border-border bg-transparent font-display text-sm font-semibold text-accent-foreground hover:border-border! hover:bg-accent! hover:text-accent-foreground! focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                    className,
                )}
            >
                <Share2 data-icon="inline-start" />
                Share
            </Button>
        );
    }

    return (
        <Popover
            open={!disabled && isPopoverOpen}
            onOpenChange={(open) => {
                if (!disabled) setIsPopoverOpen(open);
            }}
        >
            <PopoverTrigger render={trigger} />
            <PopoverContent className="border-2 border-border">
                <PopoverHeader>
                    <PopoverTitle className="font-display">Share this link</PopoverTitle>
                    <PopoverDescription>Copy the link or share it through LINE.</PopoverDescription>
                </PopoverHeader>
                <div className="flex flex-col gap-1">
                    <Button
                        variant="outline"
                        type="button"
                        disabled={disabled}
                        onClick={handleCopy}
                        className="border-2 border-border font-display text-foreground hover:bg-accent hover:text-accent-foreground"
                    >
                        {copied ? <Check data-icon="inline-start" /> : <Copy data-icon="inline-start" />}
                        {copied ? "Copied" : "Copy link"}
                    </Button>
                    <Button
                        variant="outline"
                        disabled={disabled}
                        render={
                            <a
                                href={`https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(url ?? (typeof window !== "undefined" ? window.location.href : ""))}`}
                                target="_blank"
                                rel="noreferrer"
                            />
                        }
                        className="border-2 border-border font-display text-foreground hover:bg-accent hover:text-accent-foreground"
                    >
                        <ExternalLink data-icon="inline-start" />
                        Share to LINE
                    </Button>
                </div>
            </PopoverContent>
        </Popover>
    );
}
