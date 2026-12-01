import { Users } from "lucide-react";
import Image from "next/image";

type TeamLogoProps = {
    imageUrl: string | null;
    name: string;
    size?: "small" | "large";
};

export function TeamLogo({ imageUrl, name, size = "small" }: TeamLogoProps) {
    const isLarge = size === "large";

    return (
        <span
            className={`flex shrink-0 items-center justify-center overflow-hidden border-2 border-border bg-accent text-accent-foreground ${
                isLarge ? "size-14" : "size-10"
            }`}
        >
            {imageUrl ? (
                <Image
                    alt={`${name} logo`}
                    className="size-full object-cover"
                    height={isLarge ? 56 : 40}
                    src={imageUrl}
                    unoptimized
                    width={isLarge ? 56 : 40}
                />
            ) : (
                <Users aria-hidden className={isLarge ? "size-7" : "size-5"} />
            )}
        </span>
    );
}
