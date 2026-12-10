# Architecture

**This document describes the CURRENT architecture. The project is NOT currently feature-based.**

KBU Hackathon 2026 is a Next.js App Router application for a single KBU hackathon event. Route groups organize the workspaces without changing their URLs:

- `app/(public)` contains public discovery, the consolidated participant information on the homepage, registration, and login pages. `/login` is the single login route and switches between participant and management access with tabs.
- The homepage winner showcase is rendered above the event information when a winner reveal is configured or homepage-published winner records exist. The public query only returns published winners after `EventSettings.winnerRevealAt` when configured, and placement order is fixed by the `WinnerPlacement` enum: 1st Runner-Up, Winner, 2nd Runner-Up.
- `app/(stage)` is the fullscreen group (without the public site chrome) for projected pages. `/first-ever` is the public event identity display, `/kickoff` is the countdown and reveal stage, `/pitch-day/spin` is the authenticated live draw, `/pitch-day` is the authenticated Pitch Day 2 team-order stage, `/meet-the-judges` plus `/meet-the-teams` are authenticated autoplay presentations, `/winner-stage/preview/[winnerId]` is a protected presentation-only winner preview, and `/winner-stage/{first-runner-up|winner|second-runner-up}` are protected placement-specific winner screens. Pitch Day order is persisted in `pitch_session` and `pitch_session_entry`; organizers/admins can spin or manually reorder eligible teams from `/panel/pitch-day`, and the stage loads the saved order. Judge content is managed from `/panel/meet-the-judges`; team presentation data is limited to approved, non-archived teams. Winner reveal state is persisted in the singleton `winner_show_session`; organizers/admins control winner reveals from `/panel/winners/show`.
- `app/(participant)/team` is the approved team workspace.
- The participant sidebar's notification unread badge is a client-only enhancement: it calls the authorized unread-count server action after the sidebar mounts, refreshes on visibility changes and notification-read events, and does not block the workspace layout's initial render.
- `app/(management)/panel` is the organizer panel.
- The spin route loads `getEligiblePitchTeams()` alongside `getPitchSession()`. Ready/reel UI uses eligible candidates independently of saved entries; the reveal uses the saved action result. No initial session is required. Eligibility is queried again by the server action before order replacement.
- Pitch Day pages stream protected server content under Suspense; authorization precedes every data load. Spin transport failures restore a retryable error state. Management prevents overlapping reorders and rolls back failed optimistic saves, refreshing saved data when the action returns an error.
- Pitch order writes take PostgreSQL transaction advisory lock `(532, 2)` before reading the canonical session. The oldest existing session (creation time, then ID) is retained; first creation uses ID `pitch-day-2`. All entry replacement and audit writes are atomic. Reorders reject duplicates, foreign/ineligible IDs and missing saved eligible members, and append newly eligible teams in ID order. Saved reads filter by current eligibility without changing stored positions; counts use the same predicates as initial loading. Existing sessions and team data are not deleted or migrated.
- `app/(admin)/admin` is the elevated administrator panel.
- `app/api/auth/[...all]/route.ts` is the Better Auth protocol endpoint.

Keep page-specific interactive components in a private `_components` directory beside the page. Put components shared by multiple routes in `components/`. `components/ui` contains shadcn-generated source and must not be hand-edited; add components with `pnpm dlx shadcn@latest add <component>`.

Prefer Server Components. Use client components only for browser state, events, forms, mutations, or client-only libraries. Keep navigable public, participant, and management destinations in `lib/navigation.ts`.

## Components and navigation

- Prefer Server Components. Add `"use client"` only when a component needs browser state, events, effects, or a client-only library.
- Keep page files server-rendered where possible; place interactive behavior in focused client components.
- Maintain public, participant, and management link definitions in `lib/navigation.ts`. Update that file whenever a navigation destination changes.
- The root layout renders a localized floating CTA to `/kickoff` on every route except `/kickoff`; an async server slot beneath Suspense reads cached `EventSettings` and passes the submission deadline and event end time to the client CTA, so the database read does not block the shared page shell. The CTA hides two hours after the submission deadline, falling back to the event end time when no submission deadline is available.
- `GET /api/kickoff` uses a shared Upstash token bucket keyed by the trusted client IP (60 requests per second, 600-request burst) and returns `429` with `Retry-After` when limited. This application-level guard complements, but does not replace, edge DDoS protection. The stage read caches only the stored row (`unstable_cache`, tag `kickoff`, 300s TTL, immediately expired by `updateTag` on admin save); the reveal gate is evaluated against the wall clock on every request and is never cached.
- When runtime `KICKOFF_TEAM_PROFILES_ENABLED=true`, `/kickoff` loads a minimal DTO of approved, non-archived team names and logos server-side. The route-local footer lets each visitor hide or show the animated bubbles; that preference is stored as a versioned, kickoff-scoped cookie, and reduced-motion users see a static arrangement. The variable is optional and defaults to disabled. The operator footer is hidden by default and toggled with F8.
- The kickoff footer switches among four projection presets: the existing Launchpad palette/track, Midnight Circuit with `orvien-electronic-corporate-612068.mp3`, Afterhours Signal with `atlasaudio-upbeat-corporate-636762.mp3`, and Spirit of Victory with `331music-spirit-of-victory-595019.mp3`. The selected ID is stored in `kbu-kickoff-theme-v1`; CSS variables are scoped to the kickoff shell so public and other stage routes are unaffected.
- `/first-ever` keeps its projection footer hidden by default and uses the same F8 shortcut. When revealed, it offers labeled kickoff and Spirit of Victory music toggles; the shared stage audio control stops the other track before starting a new one, and neither track autoplays.
- Sidebar and header active states come from `lib/navigation.ts`: `isActivePath` matches a path segment prefix, and `resolveActiveHref` picks the longest matching link so a parent entry (for example the panel overview) is not active on its child routes.
- Administrator and management layouts own dashboard page padding (`p-4 sm:p-6 lg:p-8`). Their pages must not add another outer padding container; use `DashboardPageHeader` and `space-y-8` for consistent page chrome.
- `/panel/winners` is the organizer/admin CRUD surface for winner records. A winner links to a submitted `Submission`, whose `Team` supplies the canonical team identity; the form does not accept free-text team or project names. Optional winner summary and image fields are presentation overrides. Winner records use draft, published, and archived states, enforce one record per placement and one winner per submission, allow archived records to return to stage-ready state, and accept only storage-owned winner images. `Winner.status` plus `stageReadyAt` gate the protected reveal; `publishedAt` independently controls homepage visibility.
- `/panel/winners/show` is the protected reveal controller. It moves one stage-ready placement through `OPEN`, `REVEAL`, and `FINISHED`/`IDLE` states. Each stage URL is independently reusable as a full-screen backdrop, but the controller and stage never expose a public presentation URL. PostgreSQL is canonical; show transitions publish a typed Upstash Realtime event on `winner-show-2026`, winner content/status changes publish a separate typed refresh event on the same channel, and archiving the active placement atomically resets the show session to `IDLE`. Stage screens fall back to authorized reads every four seconds if realtime is unavailable.
- `/winner-stage/preview/[winnerId]` is a protected, presentation-only full-screen view opened from each `/panel/winners` row. It reads the selected winner directly and is independent of `winner_show_session`; it has no navigation controls, team-record link, or audio.
- Update `README.md` and `AGENTS.md` (plus the relevant `docs/` document) whenever a feature, route, workflow, command, dependency, or external documentation link is added, removed, or materially changed. Keep the README route map aligned with the application and `lib/navigation.ts` aligned with navigable routes.
- Reuse application components from `components`. Do not place app-specific UI in `components/ui`.
- Shared poster primitives live in `components/poster-panel.tsx` (bordered flat panel) and `components/poster-breadcrumb.tsx` (accessible public breadcrumb). Use them for public detail pages and poster-style surfaces instead of recreating the border and spacing classes.
- `components/ui` is shadcn-generated source. Do not hand-edit it. This project uses shadcn's Base UI configuration; browse the [component catalog](https://ui.shadcn.com/docs/components) and add a component with `pnpm dlx shadcn@latest add <component>`.

## Loading states and navigation

- The root layout uses `nextjs-toploader` for a thin orange browser-style progress bar during client navigation. This complements, rather than replaces, page-level `Suspense` fallbacks.
- No route group has a segment-level `loading.tsx` (`app/(public)`, `(participant)/team`, `(management)/panel`, `(admin)/admin`). A `loading.js` boundary makes Next.js prefetch only the layout up to that boundary and disables the client router cache for the route, so navigation re-fetched and swapped a shell in on every visit.
- Pages are synchronous composition surfaces. Static chrome and section headings render first; only the data-dependent body sits inside `<Suspense>`. Resolve route props with `params.then()` / `searchParams.then()` inside the boundary, or extract the body into an async page-local content component rendered only inside the boundary.
- Auth guards stay outside the boundary: layouts and pages await `lib/auth/guards.ts` before rendering, so denied users get the guard's own result rather than a skeleton.
- Dashboard pages draw their fallbacks from the shared primitives in `components/dashboard-skeletons.tsx` (`DashboardListSkeleton`, `DashboardFormSkeleton`, `DashboardDetailSkeleton`, `DashboardCardGridSkeleton`, `DashboardStatGridSkeleton`). Public pages keep a skeleton next to the component it stands in for: in the page file when the body is page-local, or in the page's `_components/` directory when the body was extracted (e.g. `_components/home-announcements.tsx`, `announcements/_components/announcements-content.tsx`, `resources/[id]/_components/student-benefit-detail.tsx`). All fallbacks are built from `components/ui/skeleton` with the semantic poster tokens (`bg-foreground/10` for text bars, `bg-primary/20` or `bg-accent` for titles and accents, and `bg-background` for wash blocks) so loading UI matches the page that replaces it.
- Each dashboard route group has an `error.tsx` (`app/(admin)/admin/error.tsx`, `app/(management)/panel/error.tsx`, `app/(participant)/team/error.tsx`) for render failures inside the boundary.
- Fallbacks that stand in for visible UI carry `role="status"` and an `aria-label`. Never `fallback={null}` for visible UI.
- `next.config.ts` sets `experimental.staleTimes.dynamic` to `30` so back/forward navigation to dynamic public routes replays from the client router cache instead of refetching.
- `app/(public)/page.tsx` (read extracted to `_components/home-event.tsx`) is the exception: its read stays outside any boundary because `components/scroll-fx` scans `[data-reveal]` once on mount, and content that streams in afterwards would be skipped and stay hidden under `.fx-armed`.
- Work that follows these rules is guided by the `nextjs-app-architecture` skill in `.agents/skills/`.

## Public localization

Public locale state is resolved server-side from the `kbu-locale` cookie in `lib/i18n`. Supported values are `en` and `th`, with English as the fallback. Typed dictionaries provide public interface copy and selected dashboard shell, participant overview, and reference content, while remaining authenticated-workspace text and database-authored announcement/resource content remain unchanged until further localization work is introduced. The client language switcher updates the cookie and refreshes the current route.

The homepage remains public for authenticated users. `/login` and `/register` redirect authenticated users to their approved workspace, while the homepage renders a role-aware workspace link instead of a sign-in CTA. Public event settings are cached for 30 seconds and invalidated after organizer/admin updates; registration state is still calculated from the current request time.

## Styling

- Use Tailwind CSS v4 utilities and the semantic CSS variables defined in `app/globals.css`.
- `app/globals.css` is the single theme source. It follows the tweakcn structure: base values in `:root` and `.dark`, mapped to Tailwind through `@theme inline`, plus the shared radius, shadow, and tracking scales. Change the theme there rather than adding hardcoded colors or one-off arbitrary values in components.
- Orange is `--primary`; paper is `--background`, ink is `--foreground` and `--border`, and yellow emphasis is `--accent`. Use the semantic utilities (`bg-background`, `text-foreground`, `border-border`, `bg-primary`, `bg-accent`, `text-accent-foreground`, `text-muted-foreground`) instead of raw hex or palette classes. The default Tailwind palette remains available for intentionally non-theme states and illustrations.
- Corners are square through the radius scale, shadows are flat through the shadow scale, and heading tracking uses the shared tracking scale. Keep the structural utilities (`border-2`, `font-display`, spacing, grid, responsive variants) in components; keep design values in the theme.
- The public site loads IBM Plex Sans Thai for body text and Chakra Petch for display headings through `next/font` in `app/layout.tsx`; both include Thai and Latin glyphs. Use the `font-display` utility for poster-style headings, not body copy.
- The neobrutalist look lives in the shadcn primitives (`components/ui/button.tsx`, `input.tsx`, `textarea.tsx`, `select.tsx`, `field.tsx`, `label.tsx`, `table.tsx`, `badge.tsx`, `dialog.tsx`, `alert-dialog.tsx`). Use these primitives instead of restating border, typography, and focus classes. Use `components/poster-panel.tsx` (`PosterPanel`) for bordered card surfaces.
- Keep dashboards dense: apply the poster language to page chrome, headings, surfaces, tables, and status treatments rather than inflating data layouts.
- Preserve the full default Tailwind color palette and the existing shadcn CSS-variable theme.
- Use Lucide icons through `lucide-react`.

## Backend boundaries

Keep dependencies flowing inward:

1. `lib/contracts` contains dependency-light Zod schemas and UI-safe input/output types.
2. `lib/data` contains read-only database queries and pagination.
3. `lib/services` contains business rules, Better Auth calls, mutations, email, and transactions.
4. `lib/mappers` converts persistence/service records into contract DTOs.
5. `actions` are thin server actions: authenticate, validate `unknown` input, delegate, and return typed envelopes.

Prisma models, Better Auth responses, sessions, and exceptions must not cross into pages or client components. Date values at the UI boundary are ISO strings.

Shared responses use `ActionResult<T>`, `ListActionResult<T>`, `ListResult<T>`, and `PaginationMeta`. Validation failures use a generic message plus reusable `fieldErrors`. Lists currently use offset pagination (`page`, `pageSize`, `total`, `hasNextPage`); do not expose Prisma pagination objects.
