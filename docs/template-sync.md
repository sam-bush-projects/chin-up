# Template sync

Which pull requests merged into the template are in this repo (spec: `docs/specs/template-sync.md`). `pnpm template:sync` lists the ones with no row, and a daily workflow opens a `template-sync` issue for each.

Upstream: sam-bush-projects/ai-bootstrap
Since: 2026-12-25

| Template PR | Status  | Port | Notes                                                                                                                        |
| ----------- | ------- | ---- | ---------------------------------------------------------------------------------------------------------------------------- |
| #90         | ported  |      | In the template when this repo was copied.                                                                                   |
| #91         | ported  |      | In the template when this repo was copied.                                                                                   |
| #93         | adapted | #4   | Shorter `AGENTS.md` Status list; own handoff; the `reviewer` also lists untracked files. Includes the bug fix from #100.     |
| #100        | ported  | #4   | In the same PR as #93, because it fixes files that #93 adds.                                                                 |
| #95         | adapted | #5   | `AGENTS.md` trimmed to fit its caps. The PR template and `open-pr` gain only the `Refactor:` line.                           |
| #94         | adapted | #6   | Slice 2 of `review-verdicts`. The note in `agent-queue.md` came in its own docs PR.                                          |
| #102        | adapted | #6   | Ships with #94. The parser is travel-map's stricter one, from its PR 12.                                                     |
| #103        | ported  | #7   | Slice 4 of `review-verdicts`, its own PR: with #94 and #102 it exceeds the 600-line cap.                                     |
| #96         | adapted | #9   | Slice 3 of `review-verdicts`. `pr-verdicts.mjs` unchanged: it already counts every second line.                              |
| #98         | skipped |      | Records the template's own AC-13 live check. Ours is pending in `docs/setup.md`.                                             |
| #118        | adapted | #25  | Only its three placeholder and strikethrough fixes: the rest of the parser came with #102.                                   |
| #120        | adapted | #45  | Follow-up to #118. Script and test cases as in the template; own handoff note.                                               |
| #99         | adapted | #27  | From travel-map's port: `open-pr` step 13 also reads PR comments. Bootstrap prompt, README and `pr-loop` AC-8 left out.      |
| #101        | adapted | #29  | AC-12 of `pr-loop`, same rules, this project's dates. Bootstrap prompt left out.                                             |
| #115        | adapted | #26  | Slice 1 of `evidence-based-recommendations`. Own exempt list and handoff; other `AGENTS.md` lines trimmed to fit.            |
| #116        | adapted | #28  | Slice 2 of `evidence-based-recommendations`. Agents, skills and tests as in the template; own handoff.                       |
| #117        | adapted | #30  | Slice 3 of `evidence-based-recommendations`. Skill, retro files and tests as in the template; own handoff.                   |
| #104        | adapted | #32  | Three rules; no red-run exception (as job-alerts #187). Prompt, W51 retro left out; `retro-collect-accuracy`: with #106.     |
| #105        | adapted | #33  | Slice 3 of `setup-check`, which gets a Slices table. Check, tests and row as in the template; own `pr.md` wording.           |
| #106        | adapted | #34  | With the `retro-collect-accuracy` spec from #104. Code and tests as in the template; own AC-5, handoff. Prompt left out.     |
| #107        | adapted | #35  | Docs only: records our own AC-5 of `retro-collect-accuracy` (PR 34), not the template's result.                              |
| #108        | adapted | #36  | Slice 1 of `commit-conventions`. Code and tests as in the template; own handoff, other `AGENTS.md` lines trimmed.            |
| #109        | adapted | #37  | Slice 2 of `commit-conventions`. Workflow, ruleset file and tests as in the template; own ruleset id, setup rows, handoff.   |
| #110        | adapted | #38  | Docs only: the text of `pr-loop`, with our own date; handoff slice states.                                                   |
| #126        | adapted | #39  | Only what was new here: times, reply ids and where a "go on" counts. Step 13 had the rest since #27.                         |
| #127        | adapted | #40  | Same limits and rule. The `test-pyramid` note has our own date and says the slow run was the template's.                     |
| #128        | adapted | #41  | Slice 1 fix of `evidence-based-recommendations`. Code, tests and rule as in the template; own handoff state.                 |
| #111        | adapted | #42  | Slice 1 of `usage-handoff`. Hook, status line and tests as in the template; own handoff, other `AGENTS.md` lines shortened.  |
| #114        | ported  | #42  | In the same PR as #111, because it corrects the reminder that #111 adds.                                                     |
| #112        | adapted | #43  | Slice 2 of `usage-handoff`. Code and tests as in the template; own handoff; the spec adds that subagents get no reminder.    |
| #113        | adapted | #44  | Slice 3 of `usage-handoff`. Script, skill and tests as in the template; own handoff; two Connected tools bullets joined.     |
| #119        | adapted | #46  | Cleanup rules of `usage-handoff`, chosen by Sam. Own list of six finished handoffs; only the notes still open here moved.    |
| #121        | adapted | #48  | Docs only: `session-per-slice` and step 6 of the specs workflow, with our own Decisions entry.                               |
| #124        | adapted | #49  | Slice 4 of `usage-handoff`. Code, skill and tests as in the template, plus a merge-commit test; own handoff.                 |
| #130        | adapted | #51  | Follow-up to #120. Script and test cases as in the template; own handoff note.                                               |
| #133        | adapted | #58  | Follow-up to #130. Script and test cases as in the template; own handoff note.                                               |
| #131        | skipped |      | The template's own `harness-eval` pilot. Its spec says it is not ported.                                                     |
| #132        | skipped |      | Slice of the `harness-eval` pilot (#131), which is not ported.                                                               |
| #135        | adapted | #62  | Follow-up to #133. Script and test cases as in the template; own handoff note.                                               |
| #134        | skipped |      | Slice of the `harness-eval` pilot (#131), which is not ported.                                                               |
| #136        | skipped |      | Slice of the `harness-eval` pilot (#131), which is not ported.                                                               |
| #138        | adapted | #98  | Rules, skills, docs. Left out: prompt, README, retro and log rows, handoff notes, unbuilt `retro-collect-week`.              |
| #140        | adapted | #100 | Slice 1 of `retro-collect-week`, with its spec (from #138). Code and tests as in the template; own AC-5 numbers and handoff. |
| #141        | adapted | #102 | Slice 2 of `retro-collect-week`. Code, fixture and tests as in the template; own setup row and handoff.                      |
| #145        | adapted | #104 | Docs only: records our own AC-5 of `retro-collect-week` (PR 102), not the template's result.                                 |
| #146        | adapted | #106 | Counts `1 round` and reads past double backticks. Code, fixture and tests as in the template; own dated spec note.           |
| #147        | adapted | #105 | Final newline rule for `conflict-autofix`, as in the template. The Node 26 command was already right here (#98).             |
| #148        | adapted | #107 | Slice 4 of `cross-pr-conflicts`. Workflow, tests and comment as in the template; own decision note, setup row and handoff.   |
| #149        | adapted | #110 | `open-pr` and tests as in the template; own dated spec note. Bootstrap prompt left out.                                      |
| #150        | adapted | #111 | Follow-up to #146. Code, fixtures and tests as in the template; own ledger row. The spec does not change.                    |
| #152        | adapted | #114 | Slice 2 of `grill-me`. Skills and tests as in the template; own evidence, setup row and handoff. Bootstrap prompt left out.  |
| #151        | adapted | #115 | Test and comment as in the template; own ledger row. `open-pr` and `implement-spec` do not change.                           |
| #157        | adapted | #124 | Same versions and settings. Also `publish.yml` with its test, and `esbuild` and `workerd` in `allowBuilds`; own spec note.   |
| #160        | adapted | #125 | Hook, check script, tests and skill as in the template; same wording fix in `packages/web`; own dated spec notes.            |
| #164        | adapted | #126 | Docs only: the spec `light-route`. Rules and criteria as in the template; own counts, decisions and dependencies.            |
| #169        | adapted |      | Slice 1 of `light-route`. Code, skills and tests as in the template; own handoff, other `AGENTS.md` lines shortened.         |
