import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireOrganizerOrAdmin } from "@/lib/auth/guards";
import { getWinnerPreviewById } from "@/lib/data/winners";
import { WinnerPreviewScreen } from "../../_components/winner-preview-screen";

export default function WinnerPreviewPage({ params }: { params: Promise<{ winnerId: string }> }) {
    return (
        <Suspense
            fallback={
                <main
                    data-winner-preview=""
                    className="flex min-h-dvh items-center justify-center bg-background p-8 text-foreground"
                >
                    <p role="status" className="font-display text-lg font-bold">
                        Loading preview...
                    </p>
                </main>
            }
        >
            {params.then(({ winnerId }) => (
                <WinnerPreviewContent winnerId={winnerId} />
            ))}
        </Suspense>
    );
}

async function WinnerPreviewContent({ winnerId }: { winnerId: string }) {
    await requireOrganizerOrAdmin();
    const winner = await getWinnerPreviewById(winnerId);
    if (!winner) notFound();

    return <WinnerPreviewScreen winner={winner} />;
}
