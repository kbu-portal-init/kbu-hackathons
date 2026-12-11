"use client";

import Image from "next/image";
import { type ReactNode, useState } from "react";

type Props = {
    imageUrl: string | null;
    logoUrl: string | null;
    name: string;
    sizes?: string;
    priority?: boolean;
    placeholder: ReactNode;
};

export function TeamPhoto(props: Props) {
    return <Photo key={`${props.imageUrl ?? ""}:${props.logoUrl ?? ""}`} {...props} />;
}

function Photo({ imageUrl, logoUrl, name, sizes = "100vw", priority = false, placeholder }: Props) {
    const [failedUrls, setFailedUrls] = useState<string[]>([]);
    const src = [imageUrl, logoUrl].find((url) => url && !failedUrls.includes(url));
    if (!src) return placeholder;

    return (
        <Image
            src={src}
            alt={`${name} team photo`}
            fill
            sizes={sizes}
            unoptimized
            priority={priority}
            className="object-cover"
            onError={() => setFailedUrls((failed) => [...failed, src])}
        />
    );
}
