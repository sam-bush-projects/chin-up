---
spec: docs/specs/usage-handoff.md
---

# usage-handoff: handoff

## Plan

Reviewed 2026-12-27 by the main session. The spec came with the template copy, approved by Sam on 2026-12-17. Each slice ports the template's merged version (`sam-bush-projects/ai-bootstrap`), read against this repo's files. All tests are unit tier, in `packages/harness/test/`, under `describe("usage-handoff")`.

| AC           | Test                                                   |
| ------------ | ------------------------------------------------------ |
| AC-1 to AC-4 | `usage-watch.test.ts`                                  |
| AC-5, AC-9   | `handoffs.test.ts` (new in slice 2)                    |
| AC-6         | live, after slice 1 merges                             |
| AC-7, AC-8   | `handoffs-cli.test.ts` (new in slice 3, temp git repo) |
| AC-10        | `skills.test.ts`                                       |

- **Slice 1 (template #111 with #114):** the status line, the `usage-watch` hook, their settings, `.gitignore` and the Limits row. #114 corrects the reminder's last sentence, so it ships here.
- **Slice 2 (template #112):** `checkHandoffs()` accepts `spec: none`, the handoff template gets a `Now:` line, and Sessions says to keep it current. For room in `AGENTS.md`, #112 shortens the Limits row "Review rounds with blocking findings before asking a human" and its key in `guardrails.test.ts`. With `spec: none`, a missing Next session section and an empty `Now:` give the same single error as a missing `Now:` line. A handoff with a real spec needs no `Now:` line. Also here, left over from slice 1's review: the spec's Behaviour says that `usage-watch` is silent in a subagent.
- **Slice 3 (template #113):** the open list of `pnpm handoffs`, and the `resume` skill. No `cleanup:` lines yet. Also `implement-spec` step 9 and `open-pr` step 4 name the `Now:` line, and `docs/specs/skills.md` AC-1 and AC-8 go from seven skills to eight. For room in `AGENTS.md`, two Connected tools bullets are joined.
- **Slice 4 (template #124):** the `cleanup:` lines and the check on finished handoffs. Before it, in their own docs-only PRs: #119 (the new cleanup rules, and the handoffs of finished specs deleted) and #121 (`session-per-slice` and step 6 of `docs/specs/README.md`). Sam chose the new rules on 2026-12-27: see the spec's Decisions. What they mean for the build:
  - Merged branch: `git merge-tree --write-tree origin/main <branch>` exits 0 and prints the tree of `origin/main`. `mergeTools()` in `scripts/merge-tree.mjs` has the git helper; its `conflictPaths()` returns null for any clean merge, so compare the tree too. This repo's queue makes merge commits: test a branch merged that way as well as the squash-merged one that AC-8 names.
  - `resume` step 3 and its Never section must ask before removing a worktree. No criterion covers it, so add a test for it in `skills.test.ts`.
  - `git branch -d` refuses a squash-merged branch that has no upstream, and `resume` never uses `-D`. It reports the refused branch with the command for the human (spec, Open questions).
  - `session-per-slice` AC-1's test needs that spec's own handoff file, so the test must change before that spec is `implemented`.
- **After slice 1 merges:** the live check AC-6 (`docs/setup.md`), a human step. #125 is the template's record of its own run: ours needs its own.

## Slices

| #   | State       | Branch                         | PR  |
| --- | ----------- | ------------------------------ | --- |
| 1   | merged      | `claude/project-thread-fx6g0b` | #42 |
| 2   | merged      | `claude/project-thread-jkdyb4` | #43 |
| 3   | merged      | `claude/project-thread-ealb2m` | #44 |
| 4   | not started |                                |     |

States: `not started`, `in progress`, `in review`, `merged`.

## Next session

Start line: `Build slice 4 of docs/specs/usage-handoff.md`, in a new session from latest main, after the ports of template #119 and #121 have merged.

Now: branch: a new one from origin/main; nothing uncommitted; last `pnpm check` passed; next action: check that the #119 and #121 rows in `docs/template-sync.md` are there (if #121's is missing, port it first), then write slice 4's failing tests (AC-8, AC-9).

Read: the spec, this plan, template PR 124, `scripts/handoffs.mjs`, `packages/harness/src/handoffs.ts` and `packages/harness/test/handoffs-cli.test.ts`.

Lessons:

- `run.sh` must know a hook before `settings.json` registers it: an unknown hook exits 2, which on `UserPromptSubmit` blocks every prompt.
- The status line is blank until the folder is trusted.
- `AGENTS.md` is 17,877 bytes and 199 lines after slice 3 (caps: 18,000 bytes, under 200 lines): about 125 bytes left, and no line.
- A `Now:` line starts its line and has its text on the same line. `checkHandoffs()` requires it only with `spec: none`, so `pnpm handoffs` prints `Now: none` for a real-spec handoff that has none.
- `pnpm handoffs` skips a handoff whose spec is `implemented` or `superseded`, at the `continue` in `scripts/handoffs.mjs`. Slice 4's `cleanup:` line for it goes there.
- Only the next slice sets a merged slice's row to `merged`, so `pnpm handoffs` can show a merged slice as `in review`.
- Claude Code sets `CLAUDE_PROJECT_DIR` for the status line command, though its docs don't say so: the template tested it live on 2.1.358. AC-6 checks it again here.
