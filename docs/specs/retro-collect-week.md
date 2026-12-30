---
status: implemented # draft | approved | implemented | superseded
phase: harness # harness | product
packages: [root, harness]
evidence-date: 2026-12-28
---

# retro-collect-week: count one week only, and read every review round

## Problem

`pnpm retro:collect` has a start date and no end date, so a retro run on a Monday also counts that Monday's PRs, and the next retro counts them again. That happened to three PRs in the template; here the first retro, 2026-W52, has no earlier one to overlap with. It also shows `?` for the review rounds of 6 of the 61 PRs in 2026-W52, although all six descriptions say how many rounds ran or that no review ran (#62, #63, #65, #73, #75 and #77). The maintainer compares these numbers week to week, so both faults hide whether a lesson worked. Ported from the template's spec of the same name (`sam-bush-projects/ai-bootstrap` PRs 138 and 140).

## Scope

**In:**

- `scripts/retro-collect.mjs`: an optional `--until`, and a better reading of the reviewer line.
- `.github/workflows/retro.yml` and the `retro` skill: pass `--until`.
- The two places that say "7 days": `docs/retros/README.md` and the Behaviour section of `docs/specs/learning-loop.md`.

**Out:** (each item says where it goes instead)

- `Core lines` without whitespace-only changes → not planned; GitHub's per-file counts can't ignore them (`docs/specs/slice-sizing.md`).
- Failed runs that belong to no PR, such as `publish` on `main` (three in 2026-W52) → a later spec, in the template first.
- Weeks in the maintainer's time zone → the open question below.
- Changing which reviewer lines the `review-verdicts` check accepts → `docs/specs/review-verdicts.md`.

## Behaviour

- **`--until YYYY-MM-DD`** keeps the PRs merged on or before that UTC date, that whole day included. The heading then ends with the `--until` date instead of today. Without it, nothing changes.
- **No PRs in the range:** `No PRs merged from <since> to <until>.`, exit 0.
- **Errors**, each one `retro-collect:` line on stderr and exit 1: `--until` with no value, not a real `YYYY-MM-DD` date, or before `--since`.
- **Weekly run:** `retro.yml` passes the last full Monday to Sunday (UTC), worked out from the calendar and not from 7 days back. GitHub can start the Monday 15:00 UTC job hours late: the run of 2026-12-28 opened its issue at 00:02 UTC on 2026-12-29, titled `week of 2026-12-22`, so it left out Monday 2026-12-21. The issue title names that Monday. `retro` step 1 gives both dates of the week when it runs the collector.
- **Review rounds** come from the line that starts with `Reviewer (in session):`, after an optional bullet. A comment mark inside inline code opens no comment.
  - `not run` shows `0`, also when the line has a number.
  - `round <n>`, `<n> rounds` or `1 round` shows `<n>`; with several, the highest.
  - Anything else, or no such line, shows `?`.
  - Known gaps, both rare: `round 1 of 2 rounds` shows `2`, because the highest number wins. A comment mark in a fenced code block, or in inline code over several lines, opens a comment.

## Acceptance criteria

Test files are in `packages/harness/test/`. Fixtures are in `packages/harness/test/fixtures/retro/`.

- **AC-1:** Given PRs merged at 23:59 UTC on 2026-12-13 and at 00:00 UTC on 2026-12-14, when the collector runs with `--since 2026-12-07 --until 2026-12-13`, then only the first has a row, the totals count only it, and the heading is `## Retro data: 2026-12-07 to 2026-12-13`; without `--until`, both have rows. Given no PR in the range, then it prints `No PRs merged from 2026-12-07 to 2026-12-13.` and exits 0. — `retro-collect.test.ts`
- **AC-2:** Given `--until` with no value, `--until 2026-13-40`, or an `--until` before `--since`, then it exits 1 with one stderr line starting `retro-collect:`. — `retro-collect.test.ts`
- **AC-3:** Given `retro.yml`, when its date lines run with a fixed clock on Monday 2026-12-28, Tuesday 2026-12-29 or Sunday 2027-01-03 (UTC), then each time they give `--since 2026-12-21 --until 2026-12-27`, and the issue title ends with `2026-12-21`; given the `retro` skill, then step 1's collector command has `--until`. — `retro.test.ts`
- **AC-4:** Given a description with a comment mark in inline code (single or double backticks) above `Reviewer (in session): pass, round 2 of 2`, then the row shows `2`. Given `pass, 3 rounds`, then `3`; `pass, 1 round`, then `1`; `no blocking findings in round 1 or round 2`, then `2`; `3 rounds, the finding from round 1 is fixed`, then `3`; `not run: only Markdown`, then `0`; a sentence that only mentions the line, a real comment around it, or no line, then `?`. — `retro-collect.test.ts`
- **AC-5 (live procedure):** After merge, run `pnpm retro:collect --since 2026-12-21 --until 2026-12-27` where `gh` is signed in. Expected: 61 PRs; #62 shows 2 rounds and #4 shows 3; #63, #65, #73, #75 and #77 show 0. Results recorded below.

## Slices

| #   | ACs              | What ships                                                  | Est. core lines |
| --- | ---------------- | ----------------------------------------------------------- | --------------- |
| 1   | AC-1, AC-2, AC-3 | Walking skeleton: a retro counts one week's PRs only.       | 290             |
| 2   | AC-4, AC-5       | Review rounds shown for every description that states them. | 70              |

## Open questions

- **Whose midnight ends the week?** → default: A.

  | Option                                       | Basis          | Evidence                                                                                                                                  | Source                      |
  | -------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
  | **A. UTC, as `--since` today (recommended)** | data, judgment | The collector already compares UTC dates. A Sunday-evening merge in Denver counts in the next week, but every PR is counted exactly once. | `scripts/retro-collect.mjs` |
  | B. The maintainer's time zone                | judgment       | Matches how the week feels, but needs a time zone setting in the script and in every copy.                                                |                             |

## Decisions

Product-owner decisions, dated.

- 2026-12-29: approved by Sam in the template, with the default: a week ends at midnight UTC.
- 2026-12-29: AC-3 changed after that approval, from 7 days back to the last full calendar week, because of the late runs. Sam approved the change the same day.
- 2026-12-30: ported here under Sam's standing instruction to port every merged template change, with no new approval asked. Behaviour and AC-1 to AC-4 are the template's; the numbers in the Problem, AC-5 and the slice 1 estimate are this repo's own.
- 2026-12-30: Sam approved counting `1 round` as `1` here too, so the review-rounds rule and AC-4 changed after slice 2 merged. Ported from the template's PR 146, with inline code in double backticks and the known gaps.

## Dependencies

- learning-loop (implemented): the collector, `retro.yml` and the skill this changes. Its criteria do not change.
- retro-collect-accuracy (implemented): the counting rules, which stay.

## Live procedure results

Date, command, result, link.

- AC-5, 2026-12-30: pass. Cloud project thread with `gh` signed in, after [#102](https://github.com/sam-bush-projects/chin-up/pull/102) merged (main at `31fe75d`). `pnpm retro:collect --since 2026-12-21 --until 2026-12-27` printed 61 PRs. #62 shows 2 rounds and #4 shows 3; #63, #65, #73, #75 and #77 show 0. No PR shows `?`. Totals: 96 agent commits, 0 human commits, 556 CI runs, 3 red runs.
