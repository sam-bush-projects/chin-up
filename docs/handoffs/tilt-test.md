---
spec: docs/specs/tilt-test.md
---

# tilt-test: handoff

## Plan

Approved 2026-12-26 by Sam, with the spec.

- `packages/web/src/tilt.ts`: `facingAngle()` and `createDetector()`, no DOM. Tests: AC-1, AC-2 in `tilt.test.ts`.
- `packages/web/src/permission.ts`: `startTilt()`: permission inside the tap, one listener, 1-second sensor check, status texts. A reading with null angles is not a reading. `Tilt on` shows on permission, changes after 1 second without a reading, and returns if one arrives later. Tests: AC-3 in `permission.test.ts`.
- `packages/web/src/page.ts`: the page; tilt and buttons share one `record()`. Tests: AC-4 in `page.test.ts` (happy-dom).
- Slice 2, reviewed 2026-12-26 by the main session. It turns the whole page:
  - `packages/web/src/word-direction.ts`, no DOM: `createDirection()` returns a function `(upright: boolean, beta?: number | null, gamma?: number | null) => Turn`, with `type Turn = "none" | "cw" | "ccw"`. It remembers the last direction, `cw` at first. A sideways window gives `none` but does not forget the direction.
  - Right edge up is `-cos(beta) * sin(gamma)`, not the sign of gamma alone: over 0.5 is `cw`, under -0.5 is `ccw`, between them keep the last. Also keep it when `Math.abs(facingAngle(beta, gamma)) > 45`, or on a null or missing reading.
  - `page.ts` sets `root.dataset.turn` on mount, on each reading and on the window's `resize` event. Upright is `win.innerHeight > win.innerWidth`.
  - `style.css` turns `#app` itself, so everything in it turns. Turned, it is `100dvh` wide and `100dvw` high, and the safe-area padding turns with it. The answer buttons are 25% of the page's height, not `25vh`.
  - Tests: AC-6 in `word-direction.test.ts`: the function, and the mounted page through `data-turn`. `fake-window.ts` gains `innerWidth`, `innerHeight` and a way to resize. happy-dom does no layout, so the main session checks the CSS in a real browser.
- Slice 3, reviewed 2026-12-27 by the main session. Start goes full screen:
  - `packages/web/src/full-screen.ts`: `goFullScreen(win: Window): void`. It calls `win.document?.documentElement?.requestFullscreen?.({ navigationUI: "hide" })` and swallows both a throw and a rejection. No unprefixed method, no call.
  - `page.ts` calls it in the Start click handler, right after `startTilt(...)`, with nothing awaited between them. `startTilt` asks for permission before its first `await`, so permission comes first and both are inside the tap.
  - `round-page.ts` is not touched: `play-round` calls the helper from its own Start.
  - Tests: AC-8 in `full-screen.test.ts`: the mounted page with a fake `document.documentElement` on the fake window (order, once, options), a rejecting, a throwing and a missing `requestFullscreen`.
- Slice 1 touches more than 4 source files because it sets up the package. It stays one slice: a part of it could not be tried on a phone.
- Watch in AC-7: Android can lock rotation in landscape, which could show the word upside down. Fixing that needs a spec change.

## Slices

| #   | State     | Branch                         | PR  |
| --- | --------- | ------------------------------ | --- |
| 1   | merged    | `claude/project-thread-6f86x5` | #31 |
| 2   | merged    | `claude/project-thread-jpg4oa` | #50 |
| 3   | in review | `claude/project-thread-jpg4oa` |     |

## Next session

Start line: `Record the live results of docs/specs/tilt-test.md`, in a new session from latest main, once Sam has tried AC-5 and AC-7 on both phones. No slice is left to build.

Now: branch `claude/project-thread-jpg4oa` (slice 3), nothing uncommitted, last `pnpm check` passed, next action: merge slice 3's PR, then Sam runs AC-5 and AC-7.

Read: this file, the spec, `packages/web/AGENTS.md`.

Lessons:

- Left from `play-round`: once AC-5 and AC-7 are recorded, move the tilt test off `/` (for example to `/?tilt`) and fix the browser tab, which still says "Chin Up tilt test" on the game's pages.
- happy-dom does no layout. Check pages with Playwright against `vite preview`; `page.clock` plays a 60-second round in an instant.
- Cloudflare adds a bot-check script to every HTML page on this domain unless `Cache-Control` has `no-transform`. After publishing, compare the live HTML with `dist/index.html`.
- First Android try, 2026-12-26: the window stayed upright, so slice 2 turns the whole page, not only the word.
- Newer Chromium has `DeviceOrientationEvent.requestPermission` too, and headless Chromium refuses it. To test tilt in a headless browser, replace it with one that answers `granted`.
- `pnpm refactor:check --start` fails in the sandbox on Sam's VM (`git add` stops at the sandbox's placeholder files). Compare file hashes from before and after the refactor instead.
- Looking down at the phone is about +45 degrees, so lowering it to read the counts can add a Pass. In AC-5 and AC-7, read the counts with the phone still upright.
- Commits must be signed. In a cloud session they are signed automatically as Claude. On Sam's VM the sandbox hides the signing key, so Sam runs `git commit` there.
- CI fix round 1 of 2 on PR 31: the harness e2e tests run `pnpm check` in a repo copy with linked `node_modules`, and there Vite would not load the network guard for the happy-dom tests. `server.fs.strict: false` in `packages/web/vitest.config.ts` fixes it. Run `pnpm test:e2e` before the push when a package's test setup changes.
