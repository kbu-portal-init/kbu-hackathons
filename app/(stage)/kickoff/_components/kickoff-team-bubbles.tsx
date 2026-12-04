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
    "--kickoff-balloon-left": string;
    "--kickoff-balloon-drift": string;
    "--kickoff-balloon-top": string;
    "--kickoff-balloon-size": string;
    "--kickoff-balloon-sway-duration": string;
};

const balloonTones = [
    { body: "bg-primary text-primary-foreground", knot: "bg-primary" },
    { body: "bg-accent text-accent-foreground", knot: "bg-accent" },
    { body: "bg-secondary text-secondary-foreground", knot: "bg-secondary" },
] as const;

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
                {teams.map((team, index) => {
                    const seed = seededValue(`${team.id}${animationSeed}`, 0);
                    const duration = 24 + seed * 18;
                    const horizontalDrift = (seededValue(`${team.id}${animationSeed}`, 31) - 0.5) * 96;
                    const lane = teams.length > 1 ? 8 + (index / (teams.length - 1)) * 84 : 50;
                    const laneJitter = (seededValue(`${team.id}${animationSeed}`, 7) - 0.5) * 8;
                    const toneIndex = Math.min(
                        balloonTones.length - 1,
                        Math.floor(seededValue(`${team.id}${animationSeed}`, 41) * balloonTones.length),
                    );
                    const tone = balloonTones[toneIndex] ?? balloonTones[0];
                    const size = 76 + seededValue(`${team.id}${animationSeed}`, 53) * 34;
                    const style: BalloonStyle = {
                        animationDelay: `${-seed * duration}s`,
                        animationDuration: `${duration}s`,
                        "--kickoff-balloon-left": `${Math.min(92, Math.max(8, lane + laneJitter))}%`,
                        "--kickoff-balloon-drift": `${horizontalDrift}px`,
                        "--kickoff-balloon-top": `${8 + seededValue(`${team.id}${animationSeed}`, 17) * 72}vh`,
                        "--kickoff-balloon-size": `${size}px`,
                        "--kickoff-balloon-sway-duration": `${2.8 + seededValue(`${team.id}${animationSeed}`, 67) * 2.4}s`,
                    };
                    const initial = Array.from(team.displayName.trim())[0] ?? "?";

                    return (
                        <div
                            key={team.id}
                            className="kickoff-team-balloon absolute -bottom-36 h-(--kickoff-balloon-size) w-(--kickoff-balloon-size) -translate-x-1/2"
                            style={style}
                        >
                            <div className="kickoff-team-balloon-sway relative size-full">
                                <span
                                    className={`kickoff-team-balloon-sphere relative isolate flex size-full flex-col items-center justify-center gap-1 overflow-hidden rounded-full border-2 border-foreground/35 px-3 pb-2 text-center ${tone.body}`}
                                >
                                    <span className="relative z-10 grid aspect-square w-[38%] shrink-0 place-items-center overflow-hidden rounded-full border border-foreground/35 bg-background/70">
                                        {team.imageUrl ? (
                                            <Image
                                                alt=""
                                                className="size-full rounded-full object-cover"
                                                height={48}
                                                src={team.imageUrl}
                                                style={{ clipPath: "circle(50%)" }}
                                                unoptimized
                                                width={48}
                                            />
                                        ) : (
                                            <span className="absolute inset-0 grid place-items-center font-display text-center text-lg font-bold leading-none sm:text-xl">
                                                {initial}
                                            </span>
                                        )}
                                    </span>
                                    <span className="relative z-10 line-clamp-2 w-[86%] wrap-break-word text-[10px] font-semibold leading-tight sm:text-xs">
                                        {team.displayName}
                                    </span>
                                </span>
                                <span
                                    className={`absolute top-[calc(100%-2px)] left-1/2 z-10 h-3 w-3 -translate-x-1/2 [clip-path:polygon(0_0,100%_0,50%_100%)] ${tone.knot}`}
                                />
                                <span className="absolute top-[calc(100%+9px)] left-1/2 h-8 w-px -translate-x-1/2 bg-foreground/40" />
                            </div>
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
