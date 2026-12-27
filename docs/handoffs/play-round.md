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
- Slice 2 (AC-5, AC-7 in `round-tilt.test.ts`; AC-6 in `round.test.ts`; AC-11 in `round-page.test.ts`; AC-10 live). Details added 2026-12-27 by the main session:
  - **The 100 ms gap:** an answer counts only for a word the page has been given. `round.ts` remembers the last word `at()` returned outside a flash; `answer()` returns false when that is not the current word. One rule, for tilt and taps. Test it in `round.test.ts` under AC-3.
  - `round.ts` gains `pause(now)`, `resume(now)` and the view `{phase:"paused"}`. A pause keeps the time left; Resume runs the 3-second countdown, then the same word shows. A pause in the countdown keeps the full time. A pause in a flash keeps the answer and moves to the next word, or to the score after the last word. Both do nothing once the round is over; a second pause changes nothing; `answer()` returns false while paused.
  - `round-page.ts` pauses on `win.document`'s `visibilitychange` when `win.document.hidden`, and at the start of a round if the page is already hidden. Coming back never resumes by itself: `data-screen="paused"` shows one button, id `resume`.
  - `src/wake-lock.ts`: `createWakeLock(win)` returns `{ on(), off() }`, over `win.navigator.wakeLock`. It hides a missing API, a throw and a rejection. `on()` runs in the tap itself (Start, Resume, Play again), because Safari may want one: in Start, straight after the `startTilt()` call, without awaiting it. `off()` runs at the score; a lock that arrives after `off()` is released. The browser drops the lock when hidden, so Resume asks again.
  - Call `startTilt()` first in the Start tap, once per page load, and disable Start; the countdown starts when it settles. Its status text shows in the bar, id `status`.
  - Readings reach the detector only while `data-screen` is `word`. New `createDetector()` each time a countdown ends.
  - Turning is per screen: `data-turn` from one `createDirection()` on every screen but ready, which has no `data-turn`. Every reading and `resize` feeds it, on every screen. Paused is sideways, like the countdown it leads to.
  - `fake-window.ts` gains `document` (an `EventTarget` with `hidden`), `navigator` and a way to hide and show the page. Elements still come from the global `document`.
  - Merge the two element helpers into `src/el.ts`; the tilt page must not change otherwise. Add the AC-10 row to `docs/setup.md`.
  - Not in this slice: swapping the addresses (round at `/`, tilt at `/?tilt`) and the tab title. They wait until tilt-test AC-5 and AC-7 are recorded.
- Slice 3 (AC-8 in `round.test.ts`, AC-9 in `settings.test.ts`). Details added 2026-12-27 by the main session:
  - `round.ts`: `createRound(deck, seconds, now, random?, passes = Infinity)`. The word view gains `refused: boolean`: true once a pass was refused on the word showing. It is false again on the next word and after a pause.
  - A refused pass makes `answer()` return false, starts no flash and no lock, and adds nothing to `seen`, so Correct counts straight after it. A pass ignored for another reason (flash, countdown, pause, over, word not given yet) uses no pass and sets no `refused`.
  - `src/settings.ts`: `Settings` is `{ seconds, passes }`, with `Infinity` for unlimited. `TIMERS` (30, 60, 90, 120), `PASSES` (`Infinity`, 3, 0) and `DEFAULTS` (60, unlimited). `loadSettings(win)` and `saveSettings(win, settings)` use `win.localStorage`, key `chin-up-settings`. Save unlimited as a word, since JSON turns `Infinity` into `null`. One bad value resets both. Reading `win.localStorage` can itself throw when storage is blocked: load gives the defaults and save does nothing, with no error.
  - `round-page.ts`: the ready screen has two labelled native `<select>`s, ids `timer` and `passes`, set from the saved settings. A change saves at once and still applies when it can't be saved. `begin()` reads the current settings, so Play again keeps them.
  - `No passes left` shows in the bar, in its own element, id `notice`, empty unless `refused`. It shows after a refused pass, not as soon as the last pass is used: AC-8 names the refused pass.
  - The page tests for the selects and the notice go in `settings.test.ts`. `fake-window.ts` gains a `localStorage` that a test can share between two mounts, or make throw.
- Slice 4 (AC-12 in `round-tilt.test.ts`), reviewed 2026-12-27 by the main session. `round-page.ts` calls `goFullScreen(win)` from `src/full-screen.ts` in the Start click, after `startTilt()` and `wakeLock.on()`, with nothing awaited before it. The Resume and Play again clicks call it too, after `wakeLock.on()` (Sam, 2026-12-27). The helper hides a refusal, a throw and a missing API; no change to it.
- Slice 1 is built before the tilt live results, which the spec lists as a dependency: it uses only the `Result` type from `tilt.ts`, so they can't change it.

## Slices

| #   | State     | Branch                         | PR  |
| --- | --------- | ------------------------------ | --- |
| 1   | merged    | `claude/project-thread-8gh2fq` | #47 |
| 2   | merged    | `claude/project-thread-9jx6x5` | #52 |
| 3   | merged    | `claude/project-thread-e9gsgo` | #54 |
| 4   | in review | `claude/project-thread-9jx6x5` |     |

## Next session

Start line: `Record AC-10 of docs/specs/play-round.md`, in a new session from latest main, once Sam has played the rounds on both phones.

Now: slice 4 on branch `claude/project-thread-9jx6x5` (base main), nothing uncommitted once its PR is open, last `pnpm check` passed, next action: queue the PR when its checks are green. All four slices are built. When AC-10 is recorded, set the spec to `implemented` and delete this file.

Read: this file, the spec, `packages/web/AGENTS.md`.

Lessons:

- Cloud sessions start on Node 22. Install Node 26 with `nvm`, then `npm i -g pnpm@10.28.0`, because Node 26 has no corepack. Hooks and the commit need both on the `PATH`: link them into `~/.local/bin`, which comes before Node 22.
- happy-dom does no layout. Check pages with Playwright against `vite preview`; `page.clock` plays a 60-second round in an instant.
- The browser tab still says "Chin Up tilt test" on `/?round`. Fix it with the address swap.
- Publishing works from a cloud session: the Cloudflare connector's `execute` tool uploads `dist` to `chin-up-test`.
