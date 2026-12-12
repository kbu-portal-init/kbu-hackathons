import { Suspense } from "react";
import { requireOrganizerOrAdmin } from "@/lib/auth/guards";
import { CreditsContent } from "./_components/credits-content";

export default async function PanelCreditsPage() {
    await requireOrganizerOrAdmin();
    return (
        <main className="max-w-5xl">
            <header className="border-b-2 border-border/15 pb-5">
                <p className="font-display text-xs font-semibold text-primary">Management</p>
                <h1 className="mt-2 font-display text-[clamp(2rem,4vw,3rem)] font-bold leading-[0.95] tracking-tight text-foreground">
                    Credits
                </h1>
                <p className="mt-3 max-w-2xl text-muted-foreground">
                    Manage credit categories and the people shown on the public credits page.
                </p>
            </header>
            <div className="mt-8">
                <Suspense fallback={<p className="text-sm text-muted-foreground">Loading credits...</p>}>
                    <CreditsContent />
                </Suspense>
            </div>
        </main>
    );
}
