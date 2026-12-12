# KBU Hackathon 2026

The web platform for a single KBU hackathon event. It provides public event information, team registration and workspace, and organizer and administrator panels.

The application uses Next.js App Router, TypeScript, Prisma 7 with PostgreSQL, Better Auth, and Tailwind CSS v4. See [project status](docs/project-status.md) for implemented capabilities and remaining work.

## Routes

| Area | Routes | Access |
| --- | --- | --- |
| Public | `/`, `/announcements`, `/announcements/[announcementId]`, `/resources`, `/resources/[id]`, `/cards/[token]`, `/gallery`, `/credits`, `/kickoff` | Public event information, homepage winner showcase, image-only gallery, rolling credits, shared participant cards, and the kickoff countdown stage |
| Account | `/register`, `/login`, `/reset-password`, `/student-email/verify` | Registration, sign-in, password reset, and email verification |
| Participant | `/team`, `/team/cards`, `/team/gallery`, `/team/participant-guide`, `/team/submit`, `/team/settings`, `/team/notifications` | Approved team accounts, including multiple image submissions for gallery review |
| Management | `/panel`, `/panel/announcements`, `/panel/gallery`, `/panel/winners`, `/panel/winners/show`, `/panel/organizers`, `/panel/registrations`, `/panel/registrations/[id]`, `/panel/teams`, `/panel/teams/[teamId]`, `/api/management/teams/[teamId]/submission/pdf`, `/panel/meet-the-judges`, `/panel/credits`, `/panel/meet-the-teams`, `/panel/notifications`, `/panel/event`, `/panel/pitch-day`, `/panel/settings` | Organizers and administrators; team detail pages can export a submission PDF with the configured event title and date; credits, gallery visibility, and image approval are managed separately from winner stage readiness and homepage publication |
| Administrator | `/admin`, `/admin/audits`, `/admin/gallery`, `/admin/kickoff`, `/admin/organizers`, `/admin/settings` | Administrators; gallery control opens the shared management surface |
| Stage | `/first-ever`, `/credits`, `/pitch-day`, `/pitch-day/spin`, `/meet-the-judges`, `/meet-the-teams`, `/winner-stage/preview/[winnerId]`, `/winner-stage/podium`, `/winner-stage/first-runner-up`, `/winner-stage/winner`, `/winner-stage/second-runner-up` | Public first-event and credits displays, plus authenticated organizers and administrators for fullscreen Pitch Day 2, judge, approved-team, winner preview, combined podium, and winner reveal presentations |
| API | `/api/auth/[...all]`, `/api/password-reset/request`, `/api/announcements`, `/api/admin/users`, `/api/gallery`, `/api/gallery/[galleryImageId]/download`, `/api/participant/member-card/[memberId]/download`, `/api/upload/proxy`, `/api/upload/presign`, `/api/upload/gallery/finalize`, `/api/upload/delete`, `/api/kickoff`, `/api/realtime` | Authentication, cursor-paginated gallery reads and downloads, direct gallery upload finalization, and supporting application endpoints; protected winner-stage realtime transport |

The bilingual participant guide includes a suggested, adaptable five-minute pitch and two-minute Q&A outline, an example pitch screen, and instructions to use the organizer-provided laptop with the submitted deck, demo, and video links. The countdown is provided separately. The guide and submission form explain that pitch deck changes after the deadline are not considered for judging; externally hosted decks are not automatically frozen. The Challenge Brief links directly to the `/kickoff` challenge reveal. Kickoff, Pitch Day, and the winner sequence are full-screen stage experiences; the Pitch Day live draw keeps only a `Back` link in its footer, while its fullscreen order view keeps pause and exit controls hidden until F8. Kickoff includes four selectable projection palettes paired with local stage audio. `/kickoff`, `/first-ever`, and winner-sequence actions keep their operator controls hidden until F8 reveals them.

The shared kickoff CTA, polling endpoint, and stage configuration follow the caching and access rules described in [Architecture](docs/architecture.md). The `/first-ever` route is a public full-screen display linked only from the public footer.

The public `/gallery` is disabled until organizers or administrators enable it from `/panel/gallery`. Approved teams can submit multiple images for review from `/team/gallery`; approved images are shown without captions or team labels. Gallery uploads optimize in the browser and go directly to R2 in small concurrent batches before server-side finalization. The public viewer uses rounded natural-height masonry cards, loads approved images in automatic cursor-paginated batches as the visitor approaches the bottom, supports fullscreen navigation and downloads, and keeps auto-scroll running until the final batch. Its keyboard-only F8 footer provides the optional top-to-bottom auto-scroll control; enabling auto-scroll hides the gallery header and shared public navigation.

Approved teams can save submission drafts without a presentation URL, but finalizing requires a syntactically valid URL in that field.

The participant sidebar shows the unread notification count after the workspace loads; it refreshes when notifications are read or the tab becomes visible again.

Pitch order saves are serialized, eligibility is revalidated server-side, and saved stage reads exclude teams that are no longer eligible. See [Architecture](docs/architecture.md) for the persistence and rendering boundaries.

Winner records link to submitted projects and their teams; optional winner summaries remain presentation overrides. Winner imagery comes from the linked team's organizer-managed photo, then its existing logo, with a placeholder when neither exists. Empty summaries remain hidden on public winner cards and protected reveal screens.

Protected winner previews and the combined `/winner-stage/podium` follow `public/images/winning.png`: a warm paper background with LaunchPad’s animated network dots and lines, dark top event heading, oversized uppercase ceremony title, and orange placement labels. Reduced-motion users see a static network. Individual previews show a project-name plaque, wide photo, and team-name caption. Photos fill their frames edge to edge with centered cropping when proportions differ. Podium columns retain names above framed photos, ordered 1st runner-up, Winner, 2nd runner-up; mobile presents the Winner first. The **Open winners podium** button on `/panel/winners` opens a new tab once all three placements are stage-ready. Incomplete results show readiness without team details. The podium reads current records on opening or reloading and does not publish to the homepage or change the reveal session.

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
