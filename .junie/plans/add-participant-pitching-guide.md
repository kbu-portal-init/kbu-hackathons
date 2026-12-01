---
sessionId: session-261202-030953-11f6
---

# Requirements

### Goal
Extend `/team/participant-guide` with a clear, bilingual pitching guide for teams presenting their prototype.

### Proposed format
Treat the five-minute pitch plus two-minute Q&A as a **draft recommendation pending organizer confirmation**, not an official event rule. Suggest this five-minute flow:

- `0:00–0:45`: Problem and target users
- `0:45–1:30`: Proposed solution and its usefulness
- `1:30–3:15`: Prototype walkthrough or demonstration
- `3:15–4:15`: Technical approach and creative choices
- `4:15–5:00`: Potential impact and closing summary
- `5:00–7:00`: Questions and answers

Include concise Q&A preparation advice. Tie the outline to the published judging criteria, without inventing score weights or additional event rules.

### Scope
- In scope: a suggested, adaptable structure for the pitch and Q&A, in English and Thai.
- Out of scope: a fixed slide count, required speaker roles, equipment requirements, changes to judging weights, or a new route/navigation item.

# Technical Design

### Current implementation
`app/(participant)/team/participant-guide/page.tsx` is a server-rendered composition page that passes localized reference messages into `ReferenceSections`. `app/(participant)/team/participant-guide/_components/reference-sections.tsx` renders challenge, rules, judging, and submission articles using the existing `PosterPanel` surface. The English and Thai message dictionaries and inferred `Messages` type live in `lib/i18n/messages.ts`. `docs/project-status.md` identifies this route as bilingual and its event schedule as tentative.

### Proposed changes
Add a typed `pitch` message group in both locales for the pending-confirmation note, timed sections, and Q&A tips. Render it as a new article after judging and before submission, using the existing guide/article layout and keeping the page as a Server Component. Use the existing judging criteria as content anchors; keep the outline advisory so teams may adapt it.

### File Structure
- Modify `app/(participant)/team/participant-guide/_components/reference-sections.tsx` to render the pitch article.
- Modify `lib/i18n/messages.ts` to add matching English and Thai content.
- Update `docs/project-status.md`, `README.md`, and `AGENTS.md` to document the material guide addition under the contributor-guide convention; the route map and navigation remain unchanged.

# Testing

### Validation approach
- Check that the pitch message structure is present in both locale dictionaries and satisfies the inferred `Messages` type.
- Verify the displayed copy labels the timing as a recommendation awaiting organizer confirmation, and that each timed segment totals five minutes followed by two minutes of Q&A.
- Review the guide at narrow and wide viewport sizes for readable timing labels, no horizontal overflow, and semantic heading/list structure.
- Run `pnpm lint`, `pnpm exec tsc --noEmit`, and `pnpm build`.

# Delivery Steps

### ✓ Step 1: Add bilingual pitch guidance messages
The participant guide has matching English and Thai copy for a proposed pitch and Q&A format.
- Extend the `references.guide` messages in `lib/i18n/messages.ts` with a `pitch` group, matching the existing typed dictionary pattern.
- Add the five-minute timed segments and two-minute Q&A guidance in both locales.
- State that the timing is a suggested format pending organizer confirmation; do not imply published rules, slide limits, or judging weights.

### ✓ Step 2: Render the pitch section in the participant guide
Teams can read the suggested pitch outline directly alongside the existing judging and submission guidance.
- Update `app/(participant)/team/participant-guide/_components/reference-sections.tsx` to render the localized pitch article between judging and submission.
- Reuse the current guide article and `PosterPanel` patterns; keep the content server-rendered with no new route or interactive control.
- Check the timing sequence, translated labels, semantic structure, and responsive layout.

### ✓ Step 3: Document and validate the guide addition
The project documentation reflects the new guide content, and the change passes the repository quality checks.
- Update `docs/project-status.md`, `README.md`, and `AGENTS.md` to record the material participant-guide update while leaving route/navigation definitions unchanged.
- Confirm English and Thai dictionary parity and verify that the displayed five-minute outline plus two-minute Q&A is clearly marked as a recommendation.
- Run `pnpm lint`, `pnpm exec tsc --noEmit`, and `pnpm build`.