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
        <Suspense fallback={<div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">Loading credits...</div>}>
            <CreditsContent />
        </Suspense>
    );
}

async function CreditsContent() {
    return <CreditsPageContent categories={await listCreditCategories()} />;
}
