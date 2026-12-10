export const KICKOFF_THEME_COOKIE = "kbu-kickoff-theme-v1";

export const kickoffThemes = [
    {
        id: "launch",
        audioSrc: "/audio/kickoff-beat.mp3",
        swatchClassName: "bg-orange-500",
    },
    {
        id: "midnight",
        audioSrc: "/audio/orvien-electronic-corporate-612068.mp3",
        swatchClassName: "bg-cyan-400",
    },
    {
        id: "afterhours",
        audioSrc: "/audio/atlasaudio-upbeat-corporate-636762.mp3",
        swatchClassName: "bg-violet-400",
    },
    {
        id: "victory",
        audioSrc: "/audio/331music-spirit-of-victory-595019.mp3",
        swatchClassName: "bg-amber-300",
    },
] as const;

export type KickoffThemeId = (typeof kickoffThemes)[number]["id"];

export function getKickoffThemeId(value: string | undefined): KickoffThemeId {
    return kickoffThemes.some((theme) => theme.id === value) ? (value as KickoffThemeId) : kickoffThemes[0].id;
}

export function getKickoffTheme(themeId: KickoffThemeId) {
    return kickoffThemes.find((theme) => theme.id === themeId) ?? kickoffThemes[0];
}
