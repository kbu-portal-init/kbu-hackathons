# KBU Hackathon 2026 contributor guide

KBU Hackathon 2026 is a Next.js App Router application for a single KBU hackathon event. It provides public event information and the foundation for team, organizer, and administrator panels.

## Current architecture

```text
app/  actions/  components/  hooks/  lib/  prisma/  tests/  docs/
lib/: auth/ contracts/ data/ services/ mappers/
```

- Route groups organize workspaces without changing URLs: `app/(public)` (public pages and `/login`), `app/(participant)/team` (approved team workspace), `app/(management)/panel` (organizer panel), `app/(admin)/admin` (administrator panel), and `app/(stage)` (full-screen kickoff and Pitch Day projection pages). `app/api/auth/[...all]/route.ts` is the Better Auth protocol endpoint. Public event information and participant guidance are shown on the homepage. A localized root-level kickoff CTA links to `/kickoff` on every other route until two hours after the submission deadline, falling back to the configured event end time when no submission deadline exists; its cached event setting loads beneath Suspense, and its public polling API has a shared Upstash per-IP token bucket. The kickoff stage has a full-screen canvas of slowly drifting nodes, proximity links, and mint packets; reduced-motion users see a static network. It can optionally show approved teams' logos and names as animated bubbles, controlled by runtime `KICKOFF_TEAM_PROFILES_ENABLED` and the page footer toggle. After reveal, its footer controls subtitle/detail visibility and the stage shows the submission deadline as a borderless `HH:MM:SS` timer with English rotating quotes while time remains; the timer displays `00:00:00` without quotes after the deadline. Unmodified `F8` hides or restores the footer throughout `/kickoff`, ignoring editable focus and resetting visible on reload; the deadline is read when the page loads. Pitch Day 2 team order is persisted and managed at `/panel/pitch-day`; `/pitch-day/spin` provides the authenticated live draw, and `/pitch-day` shows the saved order and projection details.
- Keep page-specific interactive components in a private `_components` directory beside the page. Put components shared by multiple routes in `components/`. `components/ui` is shadcn-generated source and must not be hand-edited; add components with `pnpm dlx shadcn@latest add <component>` (Base UI configuration, see the [component catalog](https://ui.shadcn.com/docs/components)). Do not place app-specific UI in `components/ui`.
- Prefer Server Components. Add `"use client"` only when a component needs browser state, events, effects, forms, mutations, or a client-only library. Keep page files server-rendered where possible.
- The participant dashboard sidebar loads its notification unread count lazily after mount; do not move this count into the team layout's initial server render. Refresh it after notification reads and when the document becomes visible.
- The shared `StageMusicToggle` provides optional looping music on kickoff and Pitch Day. Pitch Day starts off, uses 20% volume, and stops audio on unmount.
- Pitch Day management's Live sequence supports a fullscreen read-only list with automatic overflow scrolling, Pause/Resume, reduced-motion support, and a viewport-modal fallback.
- Fullscreen Live sequence includes a music toggle in its header, off on each open; closing the dialog stops playback.
- The live spin stage requires confirmation before calling the spin action, including repeat spins and retries; confirmation immediately saves the replacement order.
- The spin page loads eligible draw teams separately from the saved session so first-time draws work without seeding an order. The presentation stage continues to use only saved entries.
- Pitch order writes acquire a transaction-scoped advisory lock before discovering the oldest session (creation-time/id order), preserving existing session IDs. First creation uses `pitch-day-2`. Reorders validate saved eligible membership and append newly eligible teams; saved reads filter out ineligible entries. Failed management saves restore the saved list.
- Google Analytics is optional and enabled by `NEXT_PUBLIC_GA_ID`; production builds receive it from the matching GitHub Actions repository variable.
- Full details: [`docs/architecture.md`](docs/architecture.md).

## Rules that always apply

- Read `AGENTS.md` before starting any task, then only the `docs/` document relevant to your task (routing table below).
- Maintain public, participant, and management link definitions in `lib/navigation.ts`; update it whenever a navigation destination changes.
- Update `README.md`, this file, and the relevant `docs/` document whenever a feature, route, workflow, command, dependency, or external documentation link is added, removed, or materially changed. Keep the README route map aligned with the application.
- Reuse application components from `components`. Match the existing code style; do not introduce a new pattern without flagging it in the commit/PR description.
- Keep authorization in guards and services, never only in UI code.
- Never run the development seed against production.
- `pnpm db:seed:pitch-demo` adds or updates 20 isolated Pitch Day demo fixtures (four members and one final submission each). It requires an explicit `PITCH_DEMO_DEV_TARGET` match, rejects production, and leaves existing teams and pitch order intact; see `docs/database.md`.
- Production admin accounts are provisioned manually with `pnpm admin:provision` from the released migration image; they are not created by deployment or the production seed.

## Authentication summary

Better Auth is configured in `lib/auth/config.ts` with the Prisma adapter, email/password authentication, username support, and admin capabilities. Supported `User.role` values: `team` (one shared username/password account per team), `organizer` (staff email/password), `admin` (elevated staff email/password). Team members are roster records, not Better Auth users; their `studentEmail` is used for notifications and organizer-triggered verification (hashed, single-use tokens valid for seven days, setting `studentEmailVerifiedAt`). `lib/auth/guards.ts` is the access-control boundary: it checks sessions, active bans, roles, and approved team registration status; banned accounts are denied while a ban is active, an expired ban no longer blocks. Details: [`docs/authentication.md`](docs/authentication.md).

## Backend boundaries summary

Keep dependencies flowing inward: `lib/contracts` → `lib/data` → `lib/services` → `lib/mappers` → `actions` → UI. Prisma models, Better Auth responses, sessions, and exceptions must not cross into pages or client components; date values at the UI boundary are ISO strings. Shared responses use `ActionResult<T>`, `ListActionResult<T>`, `ListResult<T>`, and `PaginationMeta`; validation failures use a generic message plus `fieldErrors`; lists use offset pagination (`page`, `pageSize`, `total`, `hasNextPage`) and never expose Prisma pagination objects. Team submission drafts may omit `presentationUrl`, but finalization requires a syntactically valid URL; sharing permissions are not checked. Details: [`docs/architecture.md`](docs/architecture.md).

## Styling

- Use Tailwind CSS v4 utilities and the semantic CSS variables defined in `app/globals.css`.
- `app/globals.css` is the single theme source, structured like tweakcn: base values in `:root` and `.dark`, mapped to Tailwind through `@theme inline`, with shared radius, shadow, and tracking scales. Change design values there, not in components.
- Use the semantic tokens exposed as utilities (`bg-background`, `text-foreground`, `border-border`, `bg-primary`, `bg-accent`, `text-accent-foreground`, `text-muted-foreground`, and related variants) throughout the codebase. Keep structural utilities (`border-2`, `font-display`, spacing, grid, responsive variants) in markup.
- The neobrutalist look lives in the shadcn primitives themselves (`components/ui/button.tsx`, `input.tsx`, `textarea.tsx`, `select.tsx`, `field.tsx`, `label.tsx`, `table.tsx`, `badge.tsx`, `dialog.tsx`, `alert-dialog.tsx`). Use them directly instead of duplicating border, typography, and focus classes across pages. Card surfaces live in `components/poster-panel.tsx` (`PosterPanel`).
- Preserve the full default Tailwind color palette and the existing shadcn CSS-variable theme.
- Use Lucide icons through `lucide-react`.

## Quality checks

Run the relevant checks before finishing a change:

```bash
pnpm lint
pnpm exec tsc --noEmit
pnpm build
```

Biome intentionally excludes `components/ui`. Do not use a whole-project formatter command to modify those generated files. Husky runs lint-staged before commits.

Pull requests targeting `dev` also use the separate `Vercel Preview` workflow, which requires the `VERCEL_TOKEN`, `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID` GitHub Actions secrets.

## Git rules summary

- Create or claim the GitHub issue first; assign yourself and comment `Working on this`.
- Branch from `dev` as `<type>/<short-description>` (lowercase kebab case, e.g. `feat/team-settings`); open the PR into `dev`, never directly into `main`.
- Release `dev` → `main` through a separate pull request. Squash-and-merge feature PRs into `dev`; use a merge commit for `dev` → `main` so `dev` stays an ancestor of `main`.
- Link issues with `Closes #<issue-number>` and run the quality checks before handing off. Details, workflows, and the PR body template: [`docs/git-workflow.md`](docs/git-workflow.md).

When using GitHub CLI, distinguish between tool availability, authentication, and authorization. If a command fails, report the exact failure before concluding what is unavailable. For example, `gh` may be installed and available while its stored GitHub token is invalid or lacks permission; describe that as an authentication or permission failure, not as an unavailable CLI.

## Documentation Routing

| Area | Documentation |
|---|---|
| Architecture / code organization | `docs/architecture.md` |
| Auth / roles / guards / verification | `docs/authentication.md` |
| Registration / login / team-account flows | `docs/login-flow.md`, `docs/registration-flow.md`, `docs/team-account-lifecycle.md` |
| Prisma / PostgreSQL / migrations | `docs/database.md` |
| Database design reference | `docs/database-design.md` |
| Cloudflare R2 / uploads | `docs/storage.md` |
| Local development / quality checks | `docs/development-workflow.md` |
| Docker / production / deployment | `docs/deployment.md` |
| Branches / PRs / commits | `docs/git-workflow.md` |
| Implemented features / remaining work | `docs/project-status.md` |

Agents should only need to read the detailed document relevant to their task.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

**Reminder: feature-based architecture is NOT currently adopted. Do not reorganize the codebase into `features/` — keep the current `app/ actions/ components/ hooks/ lib/ prisma/ tests/ docs/` structure.**

<!-- antislop:start -->
## antislop

For UI, copy, people, mobile layout, or code comments work, read `.agents/skills/antislop/SKILL.md` (the core filter). It also defines the delivery gate and tells you when to load a specialized skill. The optional skill folders (`antislop-ui`, `antislop-copywriting`, `antislop-human`, `antislop-layoutmobile`, `antislop-code`) are not installed in this repository; they come with the antislop release the maintainer fetches.

Before starting UI work, ask the user when antislop applies: during the work, or after it is done.
<!-- antislop:end -->

## Public language support

The public site supports English and Thai through the `kbu-locale` cookie and typed dictionaries in `lib/i18n`. English is the fallback. The switcher preserves the current URL and refreshes server-rendered pages. Interface copy is translated across the homepage, announcements, resources, registration, login, and reset-password flows. Database-authored announcement/resource content remains in its authored language. Authenticated workspaces are not fully bilingual; translated coverage is limited to shared shells, the participant guide (including an adaptable suggested five-minute pitch and two-minute Q&A outline), and the participant team overview where implemented.
