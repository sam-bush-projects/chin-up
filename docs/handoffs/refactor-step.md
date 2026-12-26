---
spec: docs/specs/refactor-step.md
---

# refactor-step: handoff

## Plan

Reviewed 2026-12-26 by the main session, under Sam's standing instruction for this work to ask for approval of specs only, not plans. Both slices are ports from the template, `sam-bush-projects/ai-bootstrap`. Port the merged files, adapted to this repo.

### Slice 1: the `refactorer` agent in the build order

AC-1, AC-2, AC-3 (AC-8 is checked live after merge). Template #93, with its bug fix #100.

1. Tests: `packages/harness/test/refactor-step.test.ts`, with the #100 test for `git diff --merge-base`. `refactorer` joins the lists in `agents.test.ts` and `guardrails.test.ts`. No assertion is removed.
2. `packages/harness/src/agents.ts`, `.claude/agents/refactorer.md`, `.claude/agents/reviewer.md`, `.claude/skills/implement-spec/SKILL.md`.
3. Docs: `docs/models.md`, `AGENTS.md`, the harness plan, the bootstrap prompt, a dated note in `docs/specs/subagents.md`, `packages/harness/AGENTS.md`, `docs/setup.md` (live check row), the ledger row.

Different from the template: the Status list in `AGENTS.md` is shorter, to stay under 18,000 bytes. The slice touches two specs, as in the template: the new spec, and the dated note in `subagents.md`.

### Slice 2: `pnpm refactor:check` and the `Refactor:` line (new thread)

AC-4 to AC-7. Template #95.

1. Tests: `packages/harness/test/refactor-check.test.ts` on temporary git repos, and AC-7 in `refactor-step.test.ts`.
2. `scripts/refactor-check.mjs`: reuses `snapshotTree()` from `review-record.mjs` and `LOCKFILES` from `core-lines.mjs`.
3. The `package.json` script; `implement-spec` uses it in place of the temporary copy; the `Refactor:` line in the PR template and `open-pr`.
4. `AGENTS.md` and `packages/harness/AGENTS.md`.

### Risks

- Sandboxed shell commands can't write in `.claude/`, so `--undo` can't restore a hook there. It exits 2 and names the file.
- Files that git ignores are not in the snapshot.

## Slices

| #   | State       | Branch                       | PR  |
| --- | ----------- | ---------------------------- | --- |
| 1   | in review   | claude/project-thread-ix3oqt |     |
| 2   | not started |                              |     |

## Next session

Start line: `Build slice 2 of docs/specs/refactor-step.md`, in a new session from latest main, after slice 1 is merged.

Read: the spec, this file, and template #95 (its files and its merged diff).

Lessons:

- `git diff <base>` also shows changes that only main has: use `git diff --merge-base <base>`. It misses untracked files, and plain `git status --short` hides files inside a new folder.
- `AGENTS.md` is at 199 lines, and a test allows fewer than 200: a new line needs one removed.
- In a thread with several repos checked out, agents with the same name collide. Name this repo's agent file in the prompt.
