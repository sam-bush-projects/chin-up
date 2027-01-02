---
spec: docs/specs/light-route.md
---

# light-route: handoff

## Plan

Reviewed 2027-01-02 by the main session. A port of ai-bootstrap PRs 164 (the spec, merged in PR 126), 169 and 174. Tests for AC-1 to AC-6 are unit tests in `packages/harness/test/light-route.test.ts`, taken from the template; AC-7 is live.

### Slice 1 (AC-1 to AC-4)

- `scripts/security-paths.mjs` gets `patternsAt()`, moved from `review-verdicts.mjs`. `scripts/slice-size.mjs` gets `--light`. `checkSpecSlices()` checks `Route`.
- `implement-spec` gets the `## Light route` section; `resume` and the handoff template know `No plan yet`.
- `AGENTS.md`: the Limits row and `[--light]` in Commands, with other text shortened. `guardrails.test.ts` needs a pattern for the new row.
- Dated notes in the `subagents`, `refactor-step` and `skills` specs.

### Slice 2 (AC-5 to AC-7)

- Tests first: AC-5 and AC-6, and the `Route` column in `vertical-slices.test.ts`, with a dated note in that spec.
- `docs/specs/_template.md` and `docs/specs/README.md` (the five conditions), `write-spec` steps 7 and 11, a `reviewer` step, the `Route:` line in `open-pr` step 8 and the PR template.
- `AGENTS.md` Subagents: one sentence in the `docs/models.md` bullet, with other text shortened.
- An AC-7 row in `docs/setup.md`, and the spec index.

## Slices

| #   | State       | Branch                         | PR  |
| --- | ----------- | ------------------------------ | --- |
| 1   | in review   | `claude/project-thread-542mj0` |     |
| 2   | not started |                                |     |

States: `not started`, `in progress`, `in review`, `merged`.

## Next session

Start line: `Build slice 2 of docs/specs/light-route.md`, in a new session from latest main.

Now: branch `claude/project-thread-542mj0`, uncommitted none, last `pnpm check` passed, next action: queue the slice 1 PR when every check is green, then build slice 2.

Read: this file, the spec, and ai-bootstrap PR 174. Its port is ready as a patch in the project files, `chin-up-sync/light-route-both-slices.patch`.

Lessons: no slice may be marked `light` until slice 2 is merged, because only then does the `reviewer` check conditions 3 to 5. Measure `AGENTS.md` with `wc -c -l` after each edit.
