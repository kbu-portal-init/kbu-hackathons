# Security Review

## Kickoff reveal scheduling

- **Severity:** Medium
- **Finding:** Postponing a kickoff reveal could leave the old `revealAt` and reveal content in the `unstable_cache` entry. Admin saves used `revalidateTag("kickoff", "max")`, whose stale-while-revalidate behavior could let the first public request after the old reveal time return content before the new scheduled time.
- **Affected code:** `lib/data/kickoff.ts`, `lib/services/kickoff.ts`
- **Resolution:** Admin saves now call `updateTag("kickoff")` after the database transaction commits. This immediately expires the cached row, so the next request must load the saved schedule before deciding whether to reveal content.
- **Validation:** The kickoff service regression test verifies tag expiration occurs after commit. Kickoff data and action-boundary tests, targeted Biome lint, and `pnpm exec tsc --noEmit` pass.
