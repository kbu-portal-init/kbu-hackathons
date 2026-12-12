import {
    Award,
    Bell,
    CalendarDays,
    ClipboardList,
    FileText,
    Gavel,
    IdCard,
    Images,
    LayoutDashboard,
    MonitorPlay,
    Rocket,
    Settings,
    ShieldCheck,
    Trophy,
    Upload,
    Users,
} from "lucide-react";

export const publicLinks = [
    { href: "/register", label: "Register" },
    { href: "/announcements", label: "Announcements" },
    { href: "/resources", label: "Resources" },
    { href: "/gallery", label: "Gallery" },
    { href: "/credits", label: "Credits" },
    { href: "/kickoff", label: "Kickoff" },
] as const;

export const winnerPresentationLinks = {
    management: "/panel/winners",
    controller: "/panel/winners/show",
    podium: "/winner-stage/podium",
} as const;

export const participantDashboardLinks = [
    { href: "/team", label: "Our Team", icon: Users },
    { href: "/team/cards", label: "Member cards", icon: IdCard },
    { href: "/team/notifications", label: "Notifications", icon: Bell },
    { href: "/team/participant-guide", label: "Participant Guide", icon: FileText },
    { href: "/team/gallery", label: "Gallery", icon: Images },
    { href: "/team/submit", label: "Submit", icon: Upload },
    { href: "/team/settings", label: "Settings", icon: Settings },
] as const;

export const managementDashboardLinks = [
    { href: "/panel", label: "Overview", icon: LayoutDashboard },
    { href: "/panel/announcements", label: "Announcements", icon: Bell },
    { href: "/panel/gallery", label: "Gallery", icon: Images },
    { href: winnerPresentationLinks.management, label: "Winners", icon: Trophy },
    { href: winnerPresentationLinks.controller, label: "Winner reveal", icon: MonitorPlay },
    { href: "/panel/notifications", label: "Notifications", icon: Bell },
    {
        href: "/panel/registrations",
        label: "Registrations",
        icon: ClipboardList,
    },
    { href: "/panel/teams", label: "All Teams", icon: Users },
    { href: "/panel/meet-the-judges", label: "Meet the Judges", icon: Gavel },
    { href: "/panel/credits", label: "Credits", icon: Award },
    { href: "/panel/meet-the-teams", label: "Meet the Teams", icon: Users },
    { href: "/panel/pitch-day", label: "Pitch Day", icon: Rocket },
    { href: "/panel/event", label: "Event", icon: CalendarDays },
    { href: "/panel/settings", label: "Settings", icon: Settings },
] as const;

export const adminDashboardLinks = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/audits", label: "Audit logs", icon: ClipboardList },
    { href: "/admin/kickoff", label: "Kickoff", icon: Rocket },
    { href: "/admin/gallery", label: "Gallery", icon: Images },
    { href: "/panel/pitch-day", label: "Pitch Day", icon: Rocket },
    { href: "/admin/organizers", label: "Organizers", icon: Users },
    { href: "/admin/settings", label: "Settings", icon: Settings },
    { href: "/panel", label: "Management panel", icon: ShieldCheck },
] as const;

export function isActivePath(pathname: string, href: string): boolean {
    return pathname === href || pathname.startsWith(`${href}/`);
}

export function resolveActiveHref(pathname: string, hrefs: readonly string[]): string | undefined {
    return hrefs.filter((href) => isActivePath(pathname, href)).sort((a, b) => b.length - a.length)[0];
}
