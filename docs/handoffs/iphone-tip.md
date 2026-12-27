---
spec: docs/specs/iphone-tip.md
---

# iphone-tip: handoff

## Plan

Reviewed 2026-12-27 by the main session.

- `packages/web/src/iphone-tip.ts`: `iphoneTip(win: Window): HTMLElement | null`, a `<p id="tip">`, or null when it should not show.
  - iPhone: `/iPhone|iPod/` in `win.navigator.userAgent`. An iPad has full screen, so it gets no tip.
  - Opened from the Home Screen: `win.navigator.standalone === true`, or `win.matchMedia?.("(display-mode: standalone)").matches`.
  - The second line is its own `<span>`, only when `loadDecks(win)?.length` is over 0. `loadDecks` already hides unreadable storage.
  - The fake window's `navigator` has no `userAgent`, and the fake window has no `matchMedia`: both must be allowed to be missing.
- `round-page.ts`: the ready screen adds the tip last, when there is one.
- `round.css`: `#tip` is small, centred text, and is hidden on a phone on its side (landscape, up to 500px high). No room there.
- `index.html`: `<meta name="apple-mobile-web-app-capable" content="yes" />` and `<meta name="apple-mobile-web-app-title" content="Chin Up" />`. The tab title stays as it is.
- Tests, unit tier, in `packages/web/test/iphone-tip.test.ts`: AC-1 and AC-2 through the page opened with `openApp("?round")` or `mountRound`, AC-3 on the text of `index.html`. happy-dom does no layout, so the main session checks sizes in a real browser.

## Slices

| #   | State     | Branch                         | PR  |
| --- | --------- | ------------------------------ | --- |
| 1   | in review | `claude/project-thread-jpg4oa` |     |

## Next session

Start line: `Record AC-4 of docs/specs/iphone-tip.md`, in a new session from latest main, once Sam has tried the tip on an iPhone.

Now: branch `claude/project-thread-jpg4oa`, nothing uncommitted, last `pnpm check` passed, next action: once Sam approves the spec, set it to `approved`, mark the draft PR ready, and queue it when its checks are green.

Read: this file, the spec, `packages/web/AGENTS.md`.
