---
spec: docs/specs/retro-collect-accuracy.md
---

# retro-collect-accuracy: handoff

## Plan

Reviewed 2026-12-26 by the main session. A port of template PR 106, whose code and tests apply here unchanged.

AC → test map. All in `packages/harness/test/retro-collect.test.ts`, `describe("retro-collect-accuracy")`, fixture `accuracy.json`:

| AC   | Test                                                                                         | Before the fix |
| ---- | -------------------------------------------------------------------------------------------- | -------------- |
| AC-1 | a two-parent commit by a human counts in neither column and sets no `human fix`              | fails          |
| AC-1 | a one-parent human commit titled `Merge duplicate rows` counts as human, flagged `human fix` | passes (guard) |
| AC-2 | a cancelled run counts under CI runs but is not red                                          | fails          |
| AC-2 | `failure` and `timed_out` are both red and set `red CI`                                      | passes (guard) |
| AC-3 | a Dependabot commit after an agent commit counts in neither column, in any email case        | fails          |
| AC-4 | a backslash before a pipe in a title is escaped; the row has as many cells as the header     | fails          |
| AC-5 | live procedure, after merge                                                                  | n/a            |

Files, in order:

1. Fixtures: `accuracy.json` (new) and the fixture `README.md`.
2. `retro-collect.test.ts`: the new `describe`, an escape-aware `cells()` helper, and the learning-loop AC-1 red-run number (2 to 1), as the spec's Behaviour says.
3. `scripts/retro-collect.mjs`.
4. Docs: `docs/specs/learning-loop.md` Behaviour, `packages/harness/AGENTS.md`, `docs/setup.md`, `docs/template-sync.md`. The bootstrap prompt is the template's own, so it is left out.

## Slices

| #   | State  | Branch                         | PR  |
| --- | ------ | ------------------------------ | --- |
| 1   | merged | `claude/project-thread-ov0dy2` | #34 |

## Next session

Nothing is left to do here. The slice is merged, and the AC-5 live check is recorded in the spec and in `docs/setup.md`.

Lessons: numbers from past retros can't be compared with the next one.
