---
spec: docs/specs/retro-collect-week.md
---

# retro-collect-week: handoff

## Plan

Reviewed 2026-12-30 by the main session. Each slice ports the template's merged version (`sam-bush-projects/ai-bootstrap`), read against this repo's files. Tests are in `packages/harness/test/`, each in a `describe("retro-collect-week")`.

**Slice 1** (AC-1 to AC-3): template PR 140. `--until` in `scripts/retro-collect.mjs`, the calendar week in `retro.yml`, step 1 of the `retro` skill, and the docs that said "7 days".

**Slice 2** (AC-4, AC-5, est. 70 core lines): template PR 141.

1. `fixtures/retro/review-rounds.json` and the AC-4 cases in `retro-collect.test.ts`.
2. `reviewRounds()` in `scripts/retro-collect.mjs`. `template-placeholder.json` still gives `?`.
3. `docs/setup.md`: a pending live-procedure row for AC-5. `docs/specs/README.md`: the index status.

`not run` counts only right after `Reviewer (in session):`, as `scripts/pr-verdicts.mjs` reads it. Anywhere on the line would turn `pass, round 2 of 2; e2e not run` into 0.

## Slices

| #   | State     | Branch                       | PR   |
| --- | --------- | ---------------------------- | ---- |
| 1   | merged    | claude/project-thread-af9998 | #100 |
| 2   | in review | claude/project-thread-hky5gl |      |

## Next session

Start line: `Record AC-5 of docs/specs/retro-collect-week.md and close the spec`, in a new session from latest main, once slice 2's PR is merged.

Now: branch claude/project-thread-hky5gl, uncommitted none, last `pnpm check` passed, next action once slice 2's PR is merged: mark slice 2 merged, run AC-5 and record it in the spec, set the spec to `implemented` there and in the index, mark the `docs/setup.md` row done, move any lessons out of this file, then delete it.

Read: the spec, this file, the AC-5 row in `docs/setup.md`.

Lessons:

- AC-5 already looks right on real data. On 2026-12-30 slice 1's collector gave 61 PRs for 2026-12-21 to 2026-12-27, the number in `docs/retros/2026-W52.md`. Slice 2's `reviewRounds()` on the same 61 descriptions gave the rounds AC-5 expects, and no `?`. The whole command still has to run after the merge.
- `fetchData()` has no offline test, because the tests use `--input`. A run where `gh` is signed in covers it. That week takes about two minutes.
