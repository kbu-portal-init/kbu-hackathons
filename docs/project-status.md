# Project status

This document records implemented capabilities and confirmed follow-up work. Exact visual and interaction behavior belongs in source code and tests.

## Implemented foundation

The branch currently provides:

- Admin-protected organizer create, list/read, update, ban, and unban workflows.
- Admin and organizer account-ban permissions: admins may target organizers and teams; organizers may target teams only. Bans revoke sessions and write audit records.
- Organizer/admin-triggered student email verification.
- Public announcement and participant-card sharing with mobile native share and desktop copy-link/LINE actions.
- Organizer/admin event settings reads and upserts with Zod validation, ISO-string DTO mapping, atomic persistence, and audit logging, including Thai program and International program team caps whose sum is the total team capacity.
- Admin-configurable kickoff reveal: the singleton `kickoff_config` row stores `revealAt` plus stage content, edited at `/admin/kickoff` (admin-only, Zod-validated, audited). The fullscreen `/kickoff` stage reads the configuration through the public polling endpoint and never returns unrevealed content before the scheduled time. Team-profile display is optional through `KICKOFF_TEAM_PROFILES_ENABLED`.
- Public registration at `/register` collects the team roster plus the required education program (`THAI_PROGRAM` or `INTERNATIONAL_PROGRAM`), shows the remaining slots per program, and rejects submissions when the program cap is full. Approval re-checks both caps under the `event_settings` row lock. Organizer panel lists (`/panel/registrations`, `/panel/teams`) and their detail pages show each team's program. `/panel/registrations` also filters by status and program and shows status-scoped total, Thai program, and International program counts.
- Cloudflare R2 storage with server-side proxy uploads, team-owned `uploads/<team-id>/` keys, organizer/admin-owned `uploads/events/` keys, and admin-owned `uploads/admins/<admin-id>/` keys.
- Provider-neutral SMTP delivery through `sendEmail`, with predefined code-owned branded templates in `lib/services/email-templates.ts` and `sendNotification` for Better Auth password resets, student verification, registration updates, account ban/unban, and organizer account-created messages. Templates must provide HTML and plain-text fallbacks and escape dynamic values. SMTP delivery is awaited; delivery outcomes are recorded asynchronously in `AuditLog` and never change the SMTP result. Organizer/team onboarding links are single-use and valid for seven days; ordinary password-reset links remain valid for one hour.
- Prisma data models for the single event, teams, roster members, registrations, submissions, sessions, bans, audits, and verification tokens.
- Organizer/admin team management at `/panel/teams` provides paginated approved-team browsing, submission counts, team detail views, and team ban/unban actions; submissions are shown on the team detail page.
- Pitch Day 2 ordering is available at `/panel/pitch-day`: organizers/admins can spin and persist eligible submitted teams, manually reorder them, open the authenticated live draw, and open the `/pitch-day` stage with team, member, project, and submission details.
- Organizer/admin manual notifications at `/panel/notifications` can target approved teams or a specific address and choose email, in-app, or both. In-app delivery for a specific address requires a verified member of an approved team; approved team accounts read in-app notifications at `/team/notifications` and can mark them as read.
- Approved teams can save draft project submissions without a `presentationUrl`, but finalization during the configured submission window requires a syntactically valid URL in that field. Teams can view the submission state at `/team/submit`. Organizers can review full submission details from team management and reopen finalized submissions with audit records.
- `/team` is a participant overview dashboard: team identity and program, approval date, member verification status, submission state and window, unread notification count with the latest messages, and prioritized next actions. Member-card generation lives at `/team/cards`. All overview reads run in one bounded batch with no per-member or per-notification queries.
- `/team/participant-guide` is the bilingual Participant Guide with event overview, schedule, prizes, challenge/rules/judging/pitching/submission sections, resource links, and organizer help. Venue, team size, and submission window come from event settings; missing values render as an explicit to-be-announced state rather than invented data.
- Organizer/admin winner CRUD is available at `/panel/winners`; published results render on the homepage above the event information with optional reveal scheduling and fixed placement ordering.

## Remaining / follow-up work

The public interface supports English/Thai switching through the `kbu-locale` cookie and typed dictionaries across the homepage, announcements, resources, registration, login, and reset-password flows. The `/resources` student-benefit catalog, detail pages, and student email guide include Thai copy from `lib/public-data/student-benefits.ts`, with product names and URLs kept in English. Database-authored announcement/resource content remains in its authored language. Authenticated workspaces are not fully bilingual; translated coverage currently includes shared shells, the participant guide, and the participant team overview. Further authenticated-page coverage and bilingual database content remain follow-up work.

Participant registration, team settings, announcement management, audit browsing/deletion, and admin profile settings are implemented. Remaining work is primarily broader authenticated bilingual coverage, bilingual database-authored content, and any future approved-team removal workflow.
