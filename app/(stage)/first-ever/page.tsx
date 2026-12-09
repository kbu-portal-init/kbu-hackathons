import type { Metadata } from "next";
import { Suspense } from "react";
import { FirstEverStage, FirstEverStageSkeleton } from "./_components/first-ever-stage";

export const metadata: Metadata = {
    title: "First Ever Hackathon | KBU Hackathon 2026",
};

export default function FirstEverStagePage() {
    return (
        <Suspense fallback={<FirstEverStageSkeleton />}>
            <FirstEverStage />
        </Suspense>
    );
}
