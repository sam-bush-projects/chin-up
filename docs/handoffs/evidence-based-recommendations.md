---
spec: docs/specs/evidence-based-recommendations.md
---

# evidence-based-recommendations: handoff

## Plan

Reviewed 2026-12-26 by the main session: Sam's standing instruction is to approve specs only. The spec came with the template copy, approved by Sam on 2026-12-17, and is unchanged. Each slice ports one template PR (`sam-bush-projects/ai-bootstrap`), read against this repo's files, never applied blindly.

All tests are in `packages/harness/test/evidence.test.ts`, under `describe("evidence-based-recommendations")`, and run in `pnpm check`.

- **Slice 1 (AC-1 to AC-4), template #115:** `checkSpecEvidence()` in `packages/harness/src/specs.ts`, `parseTable()` in `markdown.ts`, `docs/evidence.md`, the spec template, the Limits row and the Conventions line. The code and tests are the template's. Only `LEGACY_NO_EVIDENCE` differs: it names the specs in this repo that fail the check.
- **Slice 2 (AC-5, AC-6), template #116:** `write-spec`, `implement-spec`, `planner` and `reviewer`. The patch does not apply cleanly: here a human still approves the plan, until the port of template #99 (`approval-rules`) lands. Keep the rule that is in the files at that time. Keep the exact `- None` under `### Blocking`: the `review-record` hook reads it. The `reviewer` also compares each bullet's default with the recommended row, as `docs/evidence.md` says.
- **Slice 3 (AC-7), template #117:** the `retro` skill, `docs/retros/README.md` and `docs/retros/_template.md`. Tests pin the lessons log to four columns and the retro template to five `##` headings, so add neither. Then set the spec and its index row to `implemented`.

Checker rules where the spec is silent:

- No Limits row: that is the only error.
- A question is a `- ` bullet at the start of a line under Open questions. No questions (empty, or text starting with `None`) pass, even with no `evidence-date`. Other text with no bullet is one question with no table.
- With several dates in a `trend` source, the oldest counts. Dates inside links and code spans don't.
- Not checked: that the bullet's `default:` matches the recommended row. The reviewer does that.

## Slices

| #   | State       | Branch                         | PR  |
| --- | ----------- | ------------------------------ | --- |
| 1   | in review   | `claude/project-thread-42uoiu` | #26 |
| 2   | not started |                                |     |
| 3   | not started |                                |     |

States: `not started`, `in progress`, `in review`, `merged`.

## Next session

Start line: `Build slice 2 of docs/specs/evidence-based-recommendations.md`, in a new session from latest main. It closes issue 24. First set slice 1's row to `merged`.

Read: the spec, this plan, `docs/evidence.md`, `packages/harness/test/evidence.test.ts` and template PR 116.

Lessons:

- `AGENTS.md` is at both caps (199 lines, just under 18,000 bytes): every added line replaces one.
- A spec ported from the template that is on the template's exempt list, such as `approval-rules` or `retro-collect-accuracy`, needs its name added to `LEGACY_NO_EVIDENCE` in its own port, or `pnpm check` fails.
