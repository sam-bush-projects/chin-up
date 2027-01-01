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

| #   | State  | Branch                         | PR  |
| --- | ------ | ------------------------------ | --- |
| 1   | merged | `claude/project-thread-fx6g0b` | #42 |
| 2   | merged | `claude/project-thread-jkdyb4` | #43 |
| 3   | merged | `claude/project-thread-ealb2m` | #44 |
| 4   | merged | `claude/project-thread-dcomup` | #49 |

States: `not started`, `in progress`, `in review`, `merged`.

## Next session

Start line: `Record AC-6 of docs/specs/usage-handoff.md`, in a new session from latest main. No slice is left to build.

Now: branch: `claude/project-thread-fx6g0b`; nothing uncommitted; last `pnpm check` passed; next action: Sam's answer on AC-6, asked on 2027-01-01 (spec, Live procedure results). Accepted: record the decision, set the spec to `implemented` and delete this file. Otherwise: run AC-6 again with a slice in progress. Open follow-ups: Claude can ignore the reminder in its reply, and near a limit `stop-check` can block the stop that `usage-watch` asks for.

Read: AC-6 in the spec, and its row in `docs/setup.md`. The PR that records it sets the spec to `implemented` and deletes this file.

Lessons:

- `run.sh` must know a hook before `settings.json` registers it: an unknown hook exits 2, which on `UserPromptSubmit` blocks every prompt.
- The status line is blank until the folder is trusted.
- `AGENTS.md` is 17904 bytes and 199 lines after slice 4 (caps: 18,000 bytes, under 200 lines): an added line replaces another.
- A `Now:` line starts its line and has its text on the same line. `checkHandoffs()` requires it only with `spec: none`, so `pnpm handoffs` prints `Now: none` for a real-spec handoff that has none.
- `pnpm handoffs` needs `origin/main`: a clone without it gets one `handoffs:` line and exit 1. It never fetches, so run `git fetch origin main` first.
- Only the next slice sets a merged slice's row to `merged`, so `pnpm handoffs` can show a merged slice as `in review`.
- Claude Code sets `CLAUDE_PROJECT_DIR` for the status line command, though its docs don't say so: the template tested it live on 2.1.358. AC-6 checks it again here.
