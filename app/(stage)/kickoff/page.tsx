import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getEventSettings } from "@/lib/data/event-settings";
import { getKickoffStage } from "@/lib/data/kickoff";
import { getApprovedKickoffTeamProfiles } from "@/lib/data/teams";
import { isKickoffTeamProfilesEnabled } from "@/lib/env";
import { getMessages } from "@/lib/i18n/messages";
import { getLocale } from "@/lib/i18n/server";
import { StageHeader } from "../_components/stage-chrome";
import { KickoffStage } from "./_components/kickoff-stage";
import { getKickoffThemeId, KICKOFF_THEME_COOKIE } from "./_components/kickoff-themes";

export const metadata: Metadata = {
    title: "Kickoff countdown | KBU Hackathon 2026",
};

export default async function KickoffStagePage() {
    const profilesEnabled = isKickoffTeamProfilesEnabled();
    const animationSeed = profilesEnabled ? randomUUID() : "";
    const [locale, stage, eventSettings, teamProfiles, cookieStore] = await Promise.all([
        getLocale(),
        getKickoffStage(),
        getEventSettings(),
        profilesEnabled ? getApprovedKickoffTeamProfiles() : Promise.resolve([]),
        cookies(),
    ]);
    const profilesVisible = cookieStore.get("kbu-kickoff-team-bubbles-v1")?.value !== "hidden";
    const initialTheme = getKickoffThemeId(cookieStore.get(KICKOFF_THEME_COOKIE)?.value);

    return (
        <div data-kickoff-theme={initialTheme} className="min-h-dvh bg-background text-foreground">
            <StageHeader />
            <KickoffStage
                initialStage={stage}
                initialProfilesVisible={profilesVisible}
                locale={locale}
                submissionDeadline={eventSettings?.submissionDeadline ?? null}
                profilesEnabled={profilesEnabled}
                teamProfiles={teamProfiles}
                animationSeed={animationSeed}
                initialTheme={initialTheme}
                t={getMessages(locale).kickoff}
            />
        </div>
    );
}
