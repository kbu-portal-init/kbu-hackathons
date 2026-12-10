"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages";
import { isStageFooterShortcut } from "@/lib/utils/kickoff-footer-shortcut";
import { StageFooter } from "../../_components/stage-footer";

const noop = () => {};

type Props = {
    locale: Locale;
    audioLabels: Messages["stageAudio"];
};

export function FirstEverControls({ locale, audioLabels }: Props) {
    const [footerVisible, setFooterVisible] = useState(false);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (!isStageFooterShortcut(event)) return;

            event.preventDefault();
            setFooterVisible((visible) => !visible);
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);

    return (
        <StageFooter
            hidden={!footerVisible}
            locale={locale}
            profilesEnabled={false}
            profilesVisible={false}
            onToggleProfiles={noop}
            detailsEnabled={false}
            detailsVisible={false}
            onToggleDetails={noop}
            audioOptions={[
                {
                    id: "kickoff",
                    label: audioLabels.kickoffBeat,
                    audioSrc: "/audio/kickoff-beat.mp3",
                },
                {
                    id: "victory",
                    label: audioLabels.spiritOfVictory,
                    audioSrc: "/audio/331music-spirit-of-victory-595019.mp3",
                },
            ]}
        />
    );
}
