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

- Slice 2 (AC-5 in `iphone-tip.test.ts`, AC-6 live), reviewed 2026-12-27 by the main session. Only `iphone-tip.ts` and `round.css` change:
  - Pick the first line from `win.navigator.userAgent`. Inside another app: `/FBAN|FBAV|FB_IAB|Instagram/` matches, or there is no `Safari/`. Chrome: `CriOS/`. Everything else gets Safari's line. Check for another app first.
  - The word Share is a `<span class="share">` in the first line. Its icon is a CSS `::before` with an inline SVG mask in `currentColor`, so the tip's `textContent` stays the exact words. The saved-decks line stays the last `<span>`; its CSS rule must not reach the Share span.
  - The tests of slice 1 find the second line as the tip's first `<span>`: it is now the last. The test-writer updates that lookup and the Safari wording.

## Slices

| #   | State     | Branch                         | PR  |
| --- | --------- | ------------------------------ | --- |
| 1   | merged    | `claude/project-thread-jpg4oa` | #67 |
| 2   | in review | `claude/project-thread-jpg4oa` |     |

## Next session

Start line: `Record AC-4 and AC-6 of docs/specs/iphone-tip.md`, in a new session from latest main, once Sam has tried the tip on an iPhone.

Now: branch `claude/project-thread-jpg4oa`, nothing uncommitted, last `pnpm check` passed, next action: queue slice 2's PR when its checks are green, then Sam runs AC-4 and AC-6 on an iPhone.

Read: this file, the spec, `packages/web/AGENTS.md`.
