# Database

Prisma 7 uses `prisma7.config.ts`, PostgreSQL, the generated client in `generated/prisma`, and the `@prisma/adapter-pg` driver adapter. The active schema is `prisma/schema.prisma`; design references under `docs/` are not applied unless explicitly applied through migrations.

See also: [`database-design.md`](database-design.md) — data-model decisions, constraints, and adoption plan (design reference only).

Local development uses `docker-compose.local.yml` to run a postgres container on `localhost:5433`. The production `docker-compose.yml` is a full-stack spec with internal networking and no host port mapping. The `db:start`/`db:watch`/`db:stop`/`db:down` scripts reference the local file explicitly via `-f docker-compose.local.yml`.

## Commands

```bash
pnpm db:start          # start local postgres via docker-compose.local.yml
pnpm db:watch          # start postgres in foreground (logs visible)
pnpm db:stop           # stop postgres container
pnpm db:down           # stop and remove postgres container + volume
pnpm exec prisma validate --schema prisma/schema.prisma
pnpm exec prisma generate
pnpm exec prisma format --schema prisma/schema.prisma
pnpm db:seed
pnpm db:migrate
pnpm db:migrate:deploy
pnpm db:push
```

`db:migrate`, `db:migrate:deploy`, `db:push`, and `db:seed` mutate database state. Confirm the target database before running them. The development seed resets data and recreates fixture accounts, so it must never run against production.

The kickoff countdown uses the singleton `kickoff_config` table. Migrations `20261202080350_add_kickoff_config` (table) and `20261202080351_enforce_kickoff_config_checks` (PostgreSQL checks for `id = 1` and a sane `revealAt`) were created with `prisma migrate dev`; the reveal content itself is validated by the update contract, not by the database.

Winner reveal coordination uses the singleton `winner_show_session` table added by `20261210000000_add_winner_show_session`. It is the database source of truth for the protected controller and stage screens; the stage transport is an ephemeral Upstash Realtime notification and can be rebuilt from this row.

Migration `20261210120000_remove_photo_winner_show_phase` removes the unused photo phase from the winner-show enum. If an existing session is in that phase, it is converted to `REVEAL` so the active winner remains visible on stage.

Migration `20261210130000_split_winner_stage_and_home_visibility` adds `Winner.stageReadyAt`. A published winner is eligible for the protected reveal only when it has a stage-ready timestamp; homepage visibility separately requires `publishedAt`. Existing published winners are backfilled as stage-ready and keep their existing homepage publication state.

Migration `20261210140000_make_winner_summary_nullable` makes the winner project summary optional. Empty management-form values are stored as `NULL` and omitted from public winner cards and reveal content.

Migration `20261210150000_link_winners_to_submissions` links each winner to a submitted project and removes copied team/project-name columns. It backfills legacy rows by matching their stored team and project names; unresolved rows intentionally stop the migration so they can be mapped safely first.

Migration `20261210160000_add_gallery` adds the singleton `gallery_settings` table and the `gallery_image` table. Gallery settings store `isEnabled` and the public sort field (`CREATED_AT` or `UPDATED_AT`). Each image has an independent `PENDING`, `APPROVED`, `REJECTED`, or `ARCHIVED` status, may belong to an approved team, and records its storage key, submitter, reviewer, review timestamp, and optional rejection reason. Public reads filter by the enabled singleton and approved status; no caption or public team label is stored.

Migration `20261210170000_make_gallery_image_key_unique` adds a unique index for `GalleryImage.imageKey`, making gallery finalization idempotent under concurrent requests.

Migration `20261211060000_move_winner_images_to_teams` adds nullable `Team.teamImageUrl` and copies existing winner image overrides to the linked team. Migration `20261212090000_retain_winner_image_rollback_column` restores the legacy `Winner.imageUrl` column and copied values for the application rollback window; the field is marked `@ignore`, so the current Prisma client cannot read or write it. Organizers and administrators manage the team image through the team detail surface; public winner and reveal reads resolve team photo, team logo, then a UI placeholder. Remove the retained column only in a later release after the previous application can no longer be rolled back.

Migration `20261212120000_add_hackathon_credits` adds `credit_category` and `credit_member` tables. Credit members store an optional role/title, and their `sortOrder` is updated by the organizer/admin credits panel. Imports use deterministic IDs and bulk replacement transactions so approved team members and judges can be synchronized into dedicated categories without one transaction query per member; member images are not part of the credits model.

### One-off student verification expiry update

The script at `scripts/extend-student-email-verifications.sql` extends unverified legacy links created with the one-day expiry to seven days from their original issuance time. Verified records are untouched; links issued more than seven days ago remain expired. New links also use a seven-day expiry.

Back up the production database and verify the target connection before running this update. From an operator environment with `DATABASE_URL` explicitly set to the intended production database, run:

```bash
pnpm exec prisma db execute --file scripts/extend-student-email-verifications.sql
```

The script does not send replacement emails and does not restore links whose seven-day-from-issuance expiry has already passed.

Production administrators are provisioned separately with `pnpm admin:provision`. Set `ADMIN_USERS` and a temporary `ADMIN_DEFAULT_PASSWORD` in `/opt/hackathon/.env.production`, then run the command manually through the released migration image. This is not part of deployment.

Run the provisioning command on the production host from `/opt/hackathon`:

```bash
IMAGE_REPOSITORY=ghcr.io/kbu-portal-init/kbu-hackathons \
IMAGE_TAG=<deployed-commit-sha> \
docker compose --env-file /opt/hackathon/.env.production \
  --profile migrate run --rm migrate pnpm admin:provision
```

The shared password lets operators provision accounts non-interactively and applies only to newly created admins; existing accounts and passwords remain unchanged. Have each new admin change the temporary password immediately through the account password or reset flow, and keep the production environment file root-readable only.

## Database environment variables

### Pitch Day demo fixtures

`pnpm db:seed:pitch-demo` adds 20 `[Demo]` approved, non-archived teams with four members each and validated final submissions. It does not reset existing data, change event settings, send email, or change the saved pitch order. Reruns update the same fixture IDs in one transaction and verify 20 eligible teams, 80 members, and 20 final submissions before committing. Conflicting non-fixture records abort the transaction.

Confirm the development target first, then set `PITCH_DEMO_DEV_TARGET` to the exact `hostname:port/database` from `DATABASE_URL` (without credentials). The script refuses production environments and requires this explicit target match. It loads `.env`, with existing environment variables taking precedence.

```powershell
$env:PITCH_DEMO_DEV_TARGET = 'localhost:5433/kbu_hackathon'
pnpm db:seed:pitch-demo
```

Fixtures have no login credentials, team logos, or member photos, so they exercise image fallbacks. Member addresses satisfy the required student domain but are synthetic and unverified; do not send notifications to them. Project links use `example.com` placeholders. Spin from `/panel/pitch-day` afterward to include these teams in the saved order.

Judges are stored in the `judge` table with a name, position, organization, optional direct `imageUrl`, and presentation `sortOrder`. Organizer and administrator actions manage judge CRUD. Presentation teams are queried from approved, non-archived `Team` records with their existing logos and member profile images.

- `DATABASE_URL` — the Prisma/PostgreSQL connection string.
- `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` — used by the Docker database and the production Compose deployment.

The full list of required environment categories for local development is in `docs/development-workflow.md`.
