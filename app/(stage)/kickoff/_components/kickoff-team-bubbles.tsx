import Image from "next/image";
import { type CSSProperties, memo } from "react";
import type { KickoffTeamProfileDTO } from "@/lib/contracts/teams";
import type { Locale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

function seededValue(value: string, salt: number): number {
    let hash = 2_166_136_261 ^ salt;
    for (let index = 0; index < value.length; index += 1) {
        hash = Math.imul(hash ^ value.charCodeAt(index), 16_777_619);
    }
    return (hash >>> 0) / 4_294_967_295;
}

type BalloonStyle = CSSProperties & {
    "--kickoff-balloon-drift": string;
    "--kickoff-balloon-top": string;
};

export const KickoffTeamBubbles = memo(function KickoffTeamBubbles({
    animationSeed,
    locale,
    teams,
}: {
    animationSeed: string;
    locale: Locale;
    teams: KickoffTeamProfileDTO[];
}) {
    const label = getMessages(locale).kickoff.teamProfilesListLabel;

    return (
        <>
            <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
                {teams.map((team) => {
                    const seed = seededValue(`${team.id}${animationSeed}`, 0);
                    const duration = 28 + seed * 20;
                    const horizontalDrift = (seededValue(`${team.id}${animationSeed}`, 31) - 0.5) * 112;
                    const style: BalloonStyle = {
                        left: `${15 + seededValue(`${team.id}${animationSeed}`, 7) * 70}%`,
                        animationDelay: `${-seed * duration}s`,
                        animationDuration: `${duration}s`,
                        "--kickoff-balloon-drift": `${horizontalDrift}px`,
                        "--kickoff-balloon-top": `${8 + seededValue(`${team.id}${animationSeed}`, 17) * 72}vh`,
                    };
                    const initial = Array.from(team.displayName.trim())[0] ?? "?";

                    return (
                        <div
                            key={team.id}
                            className="kickoff-team-balloon absolute -bottom-32 flex w-20 -translate-x-1/2 flex-col items-center gap-1.5 opacity-85 sm:w-24"
                            style={style}
                        >
                            <span className="relative flex size-12 items-center justify-center overflow-hidden rounded-full border-2 border-border bg-accent text-accent-foreground sm:size-16">
                                {team.imageUrl ? (
                                    <Image
                                        alt=""
                                        className="size-full object-cover"
                                        fill
                                        sizes="(min-width: 640px) 64px, 48px"
                                        src={team.imageUrl}
                                        unoptimized
                                    />
                                ) : (
                                    <span className="font-display text-xl font-bold sm:text-2xl">{initial}</span>
                                )}
                            </span>
                            <span className="max-w-full truncate border border-border bg-background px-1.5 py-0.5 text-center text-[10px] font-semibold leading-tight text-foreground sm:text-xs">
                                {team.displayName}
                            </span>
                        </div>
                    );
                })}
            </div>
            <ul className="sr-only" aria-label={label}>
                {teams.map((team) => (
                    <li key={team.id}>{team.displayName}</li>
                ))}
            </ul>
        </>
    );
});
