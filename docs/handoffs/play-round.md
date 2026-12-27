---
spec: docs/specs/play-round.md
---

# play-round: handoff

## Plan

Reviewed 2026-12-27 by the main session. Tests are in `packages/web/test/`, all unit tier.

- Slice 1 (AC-1, AC-2, AC-3 in `round.test.ts`; AC-4 in `round-page.test.ts`):
  - `src/round.ts`, no DOM, owns order, countdown, clock, the 0.6-second lock, marks and score. `createRound(deck, seconds, now, random?)` returns `at(now): View` and `answer(result, now): boolean` (false when ignored). Both first advance the state to `now`, so a late timer changes nothing.
  - `View` is `{phase:"countdown",count}`, `{phase:"word",word,secondsLeft,flash}` or `{phase:"score",correct,seen}`; `seen` is `{word,mark}[]`, with mark `correct`, `pass` or `time`.
  - An answer at exactly 0.6 s counts; one at exactly the end does not. During a flash the answered word stays. The last word's flash ends before the score. Time running out in a flash adds no `time` word.
  - `src/round-page.ts`: `mountRound(root, win, { deck, random })`. It sets `root.dataset.screen` (`ready`, `countdown`, `word`, `score`), ticks with chained `win.setTimeout` of 100 ms and `performance.now()`, and never rebuilds the buttons on a tick, or a tap could be lost. Ids: `start`, `correct`, `pass`, `word`, `score`, `again`; the list is `seen`.
  - `src/sample-deck.ts`, `src/round.css`. No `vh`, `vw` or `env()` in the CSS: they mean the wrong edges once the page turns.
  - `/` stays the tilt test, so its live procedures run as written. The round is at `/?round`, picked in `main.ts`.
  - It leaves `page.ts`, `style.css` and `fake-window.ts` alone: tilt-test slice 2 changes them.
- Slice 2 (AC-5, AC-7 in `round-tilt.test.ts`; AC-6 in `round.test.ts`; AC-11 in `round-page.test.ts`; AC-10 live). Needs tilt-test slice 2 merged:
  - `round.ts` gains `pause(now)`, `resume(now)` and a `paused` view. A pause in a flash keeps the answer.
  - `src/wake-lock.ts` hides a missing API, a throw and a rejection. Ask again on Resume: the browser drops the lock when hidden.
  - Call `startTilt()` first in the Start tap, once per page load; start the countdown when it settles. New `createDetector()` when each countdown ends.
  - Turning is per screen: `data-turn` from `createDirection()` on every screen but ready. Resume is sideways, like the countdown it leads to.
  - Swap the addresses (round at `/`, tilt at `/?tilt`) once tilt-test AC-5 and AC-7 are recorded. Merge the two element helpers. Add the AC-10 row to `docs/setup.md`.
- Slice 3 (AC-8 in `round.test.ts`, AC-9 in `settings.test.ts`): `src/settings.ts` with defaults; save unlimited as a word, since JSON turns `Infinity` into `null`. One bad value resets both. A refused pass starts no flash and no lock.
- Slice 1 is built before the tilt live results, which the spec lists as a dependency: it uses only the `Result` type from `tilt.ts`, so they can't change it.

## Slices

| #   | State       | Branch                         | PR  |
| --- | ----------- | ------------------------------ | --- |
| 1   | in review   | `claude/project-thread-8gh2fq` | #47 |
| 2   | not started |                                |     |
| 3   | not started |                                |     |

## Next session

Start line: `Build slice 2 of docs/specs/play-round.md`, in a new session from latest main.

Now: slice 1 on branch claude/project-thread-8gh2fq (#47, base main), nothing uncommitted, last `pnpm check` passed, next action: once #47 has merged, start slice 2. The sideways tilt page (#50) is in main.

Read: this file, the spec, `packages/web/AGENTS.md`.

Lessons:

- Cloud sessions start on Node 22. Install Node 26 with `nvm`, then `npm i -g pnpm@10.28.0`, because Node 26 has no corepack. Hooks and the commit need both on the `PATH`.
- happy-dom does no layout. Check pages with Playwright against `vite preview`; `page.clock` plays a 60-second round in an instant.
- The browser tab still says "Chin Up tilt test" on `/?round`. Fix it with the address swap.
- The screen updates every 100 ms but `round.answer()` uses the exact time, so an answer in that gap can count for a word not shown yet. Settle it in slice 2, for tilt and taps together.
