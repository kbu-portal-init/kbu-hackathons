import type { Metadata } from "next";
import { getKickoffStage } from "@/lib/data/kickoff";
import { getMessages } from "@/lib/i18n/messages";
import { getLocale } from "@/lib/i18n/server";
import { KickoffStage } from "./_components/kickoff-stage";

export const metadata: Metadata = {
    title: "Kickoff countdown | KBU Hackathon 2026",
};

export default async function KickoffStagePage() {
    const locale = await getLocale();
    const stage = await getKickoffStage();

    return <KickoffStage initialStage={stage} locale={locale} t={getMessages(locale).kickoff} />;
}
