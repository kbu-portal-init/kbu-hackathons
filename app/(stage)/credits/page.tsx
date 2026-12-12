import type { Metadata } from "next";
import { Suspense } from "react";
import { listCreditCategories } from "@/lib/data/credits";
import { CreditsPageContent } from "./_components/credits-page-content";

export const metadata: Metadata = {
    title: "Credits | KBU Hackathon 2026",
    description: "The people behind KBU Hackathon 2026.",
};

export default function CreditsPage() {
    return (
        <Suspense
            fallback={
                <main className="flex min-h-dvh items-center justify-center bg-background text-foreground">
                    <p className="font-display text-sm font-semibold tracking-[0.14em] text-muted-foreground">
                        Loading credits...
                    </p>
                </main>
            }
        >
            <CreditsContent />
        </Suspense>
    );
}

async function CreditsContent() {
    return <CreditsPageContent categories={await listCreditCategories()} />;
}
