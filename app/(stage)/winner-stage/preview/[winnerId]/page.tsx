import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireOrganizerOrAdmin } from "@/lib/auth/guards";
import { getWinnerPreviewById } from "@/lib/data/winners";
import { WinnerPreviewScreen } from "../../_components/winner-preview-screen";
import { WinnerStageLoading } from "../../_components/winner-stage-loading";

export default function WinnerPreviewPage({ params }: { params: Promise<{ winnerId: string }> }) {
    return (
        <Suspense fallback={<WinnerStageLoading />}>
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
