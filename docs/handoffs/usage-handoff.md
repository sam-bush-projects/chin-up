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
- **Slice 2 (template #112):** `checkHandoffs()` accepts `spec: none`, the handoff template gets a `Now:` line, and Sessions says to keep it current. For room in `AGENTS.md`, #112 shortens the Limits row "Review rounds with blocking findings before asking a human" and its key in `guardrails.test.ts`.
- **Slice 3 (template #113):** the open list of `pnpm handoffs`, and the `resume` skill. No `cleanup:` lines yet.
- **Slice 4 (template #124):** the `cleanup:` lines and the check on finished handoffs. First, as the template did, in their own docs-only PRs:
  - #119: the spec's new cleanup rules (they change AC-8), and the handoffs of finished specs deleted, so slice 4 stays under the line cap. Move notes that are still open to a live handoff.
  - #121: `session-per-slice` and step 6 of `docs/specs/README.md` say that a finished handoff is deleted.
  - Sam was asked on 2026-12-27 whether chin-up takes the new cleanup rules. Until Sam answers, the approved text stands.
- **After slice 1 merges:** the live check AC-6 (`docs/setup.md`), a human step. #125 is the template's record of its own run: ours needs its own.

## Slices

| #   | State       | Branch                         | PR  |
| --- | ----------- | ------------------------------ | --- |
| 1   | in review   | `claude/project-thread-fx6g0b` | #42 |
| 2   | not started |                                |     |
| 3   | not started |                                |     |
| 4   | not started |                                |     |

States: `not started`, `in progress`, `in review`, `merged`.

## Next session

Start line: `Build slice 2 of docs/specs/usage-handoff.md`, in a new session from latest main.

Read: the spec, this plan, template PR 112 (issue 20), `packages/harness/src/handoffs.ts` and `docs/handoffs/_template.md`.

Lessons:

- `run.sh` must know a hook before `settings.json` registers it: an unknown hook exits 2, which on `UserPromptSubmit` blocks every prompt.
- The status line is blank until the folder is trusted.
- `AGENTS.md` is at its size caps (18,000 bytes, under 200 lines), so an added line replaces another.
