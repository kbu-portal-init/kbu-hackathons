# KBU Hackathon 2026

The web platform for a single KBU hackathon event. It provides public event information, team registration and workspace, and organizer and administrator panels.

The application uses Next.js App Router, TypeScript, Prisma 7 with PostgreSQL, Better Auth, and Tailwind CSS v4. See [project status](docs/project-status.md) for implemented capabilities and remaining work.

## Routes

| Area | Routes | Access |
| --- | --- | --- |
| Public | `/`, `/announcements`, `/announcements/[announcementId]`, `/resources`, `/resources/[id]`, `/cards/[token]`, `/kickoff` | Public event information, shared participant cards, and the kickoff countdown stage |
| Account | `/register`, `/login`, `/reset-password`, `/student-email/verify` | Registration, sign-in, password reset, and email verification |
| Participant | `/team`, `/team/cards`, `/team/participant-guide`, `/team/submit`, `/team/settings`, `/team/notifications` | Approved team accounts |
| Management | `/panel`, `/panel/announcements`, `/panel/organizers`, `/panel/registrations`, `/panel/registrations/[id]`, `/panel/teams`, `/panel/teams/[teamId]`, `/panel/notifications`, `/panel/event`, `/panel/pitch-day`, `/panel/settings` | Organizers and administrators |
| Administrator | `/admin`, `/admin/audits`, `/admin/kickoff`, `/admin/organizers`, `/admin/settings` | Administrators |
| Stage | `/pitch-day`, `/pitch-day/spin` | Authenticated organizers and administrators; full-screen Pitch Day 2 team order and live draw |
| API | `/api/auth/[...all]`, `/api/password-reset/request`, `/api/announcements`, `/api/admin/users`, `/api/participant/member-card/[memberId]/download`, `/api/upload/proxy`, `/api/upload/delete`, `/api/kickoff` | Authentication and supporting application endpoints |

The bilingual participant guide includes a suggested, adaptable five-minute pitch and two-minute Q&A outline. The Challenge Brief links directly to the `/kickoff` challenge reveal.

A localized floating kickoff CTA links to `/kickoff` on every route except the kickoff stage itself, and disappears two hours after the submission deadline (falling back to the configured event end time when no submission deadline is available).
Its event-end setting loads separately from the page shell. The public kickoff polling API uses a shared Upstash token bucket (60 requests per second, with a 600-request burst per client IP).
The kickoff screen has a full-screen field of slowly drifting nodes, links that form when nodes draw near, and occasional mint data packets. It can show approved team logos and names as rising bubbles when `KICKOFF_TEAM_PROFILES_ENABLED=true`; visitors can hide or show the bubbles from the kickoff footer. After reveal, the footer also controls subtitle/detail visibility and the stage shows the submission deadline as a borderless `HH:MM:SS` timer with total hours and rotating English quotes. At the deadline, it shows `00:00:00` without quotes. Press unmodified `F8` at any point on `/kickoff` to hide or restore the footer; editable focus is ignored and the footer resets visible on reload. The deadline is read when the page loads, and the team-profile setting is server-side and defaults to off.

Approved teams can save submission drafts without a presentation URL, but finalizing requires a syntactically valid URL in that field.

The participant sidebar shows the unread notification count after the workspace loads; it refreshes when notifications are read or the tab becomes visible again.

The `/pitch-day` footer includes optional looping background music, off on each page load. Playback starts on click at 20% volume, continues between teams, and stops when leaving the page.

The fullscreen Live sequence also has Music on/off in its top-right controls. It starts off each time the view opens and stops when the view closes.

The live draw at `/pitch-day/spin` asks for confirmation before each spin, repeat spin, or retry replaces the saved order and manual adjustments. Cancel leaves the order untouched.

Pitch order saves are serialized, including concurrent first draws. Manual reorders append newly eligible teams while preserving the submitted order; failed saves restore the previous list. Saved stage reads exclude teams that are no longer eligible.

The live draw loads eligible teams independently of the saved order, allowing the first spin without a pre-existing session. Reloading the draw includes newly eligible teams; the server revalidates eligibility when saving.

At `/panel/pitch-day`, Live sequence has a Fullscreen projection view showing team positions, logos, names, and project titles. Overflowing lists scroll automatically with Pause/Resume controls; reduced motion starts paused. Escape or Exit fullscreen returns to management, with a viewport-sized modal fallback when browser fullscreen is unavailable.

## Getting started

Requirements: Node.js 22+, pnpm 10.27+, and Docker.

Copy `.env.example` to `.env` and configure the local environment. See the [development workflow](docs/development-workflow.md) for environment requirements and quality checks.

```bash
pnpm install
pnpm db:start
pnpm db:migrate
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

For Pitch Day testing, `pnpm db:seed:pitch-demo` adds 20 approved demo teams, 80 members, and 20 final submissions without resetting existing data. Confirm the development database and set `PITCH_DEMO_DEV_TARGET` as described in the [Database guide](docs/database.md).

## Documentation

| Topic | Guide |
| --- | --- |
| Architecture and code organization | [Architecture](docs/architecture.md) |
| Roles, authentication, and access control | [Authentication](docs/authentication.md) |
| Login, registration, and team accounts | [Login flow](docs/login-flow.md), [registration flow](docs/registration-flow.md), [team account lifecycle](docs/team-account-lifecycle.md) |
| Implemented features and follow-up work | [Project status](docs/project-status.md) |
| Local development, environment, and tests | [Development workflow](docs/development-workflow.md) |
| PostgreSQL, Prisma, and migrations | [Database](docs/database.md) |
| Uploads and Cloudflare R2 | [Storage](docs/storage.md) |
| Production containers and deployment | [Deployment](docs/deployment.md) |
| Branches and pull requests | [Git workflow](docs/git-workflow.md) |

Production database maintenance scripts and their safety requirements are documented in the [Database guide](docs/database.md).
