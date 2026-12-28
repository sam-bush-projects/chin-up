---
spec: docs/specs/play-round.md
---

# play-round: handoff

Slices 1 to 4 are done. This file covers slices 5 and 6.

## Plan

Slice 5. Reviewed 2026-12-27 by the main session.

- AC-13, AC-14: unit, `packages/web/test/round-notice.test.ts`, with a fake window, fake timers and a fake `document.documentElement.requestFullscreen` and `document.fullscreenElement`. Check the first number shown, that the countdown still shows just before its end, and the word at its end, for Start, Resume and Play again. AC-14: both ways a phone says it is an app, `navigator.standalone` and `(display-mode: standalone)`.
- AC-15: live procedure.
- `src/home-screen.ts` (new): one check for "opened from the Home Screen icon", moved out of `iphone-tip.ts`, used by it and by `full-screen.ts`. It must not match `display-mode: fullscreen`: a browser page in full screen matches that too.
- `src/full-screen.ts`: does nothing in the Home Screen app. It tells its caller whether the tap takes the page into full screen, and whether that was refused.
- `src/round.ts`: the countdown's length is given to `createRound` (last parameter, default 3000) and to `resume`. No DOM there.
- `src/round-page.ts`: picks 6000 or 3000 for each countdown. Ask for full screen inside the tap, in the same order as now, and await nothing new: the round must not hang on a browser that never answers.
- Existing tests stay unchanged and pass.
- Five source files, one more than the size sign allows. It stays one slice: `iphone-tip.ts` changes only to share the Home Screen check.

Slice 6. Reviewed 2026-12-27 by the main session.

- Sam wants every countdown to start from 3, so the longer one of slice 5 goes. The Home Screen app still skips full screen.
- AC-13: the same test file, now expecting 3 seconds in every case.
- `src/round.ts` and `src/round-page.ts` go back to what they were before slice 5. `src/full-screen.ts` keeps the Home Screen check and returns nothing again.

## Slices

| #   | State     | Branch                         | PR  |
| --- | --------- | ------------------------------ | --- |
| 1   | merged    | `claude/project-thread-8gh2fq` | #47 |
| 2   | merged    | `claude/project-thread-9jx6x5` | #52 |
| 3   | merged    | `claude/project-thread-e9gsgo` | #54 |
| 4   | merged    | `claude/project-thread-9jx6x5` | #55 |
| 5   | merged    | `claude/project-thread-f4liqb` | #82 |
| 6   | in review | `claude/project-thread-f4liqb` |     |

## Next session

Start line: none; slice 6 is the last.

Now: branch `claude/project-thread-f4liqb`, slice 6 built and `pnpm check` passed, next action: queue its PR when its checks are green, then AC-15 on Sam's phone.

Read: this file and the spec.

Lessons: Chrome's notice lasts over 6 seconds on Sam's phone, and a page can't turn it off. A longer countdown was tried and taken out: don't bring it back without Sam's ask.
