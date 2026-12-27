---
spec: docs/specs/look.md
---

# look: handoff

## Plan

Reviewed 2026-12-27 by the main session.

### AC → test map

- AC-1: unit with a fake measurer, `packages/web/test/word-size.test.ts`.
- AC-2, AC-3, AC-5, AC-7, AC-8: unit, `packages/web/test/look.test.ts`.
- AC-4, AC-6, AC-9: live procedures.

### Slice 1

- Tests. AC-1: `Penguin`, `Riding a roller coaster`, a 60-character word and a card of short words; prove "not at one pixel more" with a brute-force search over all breaks; the lines joined give back the card; stretch stays within 62 to 125 and fits. AC-2: contrast from the custom properties in `style.css`: text, muted and gold on page and panel, dark on gold, white bar text on both flashes at 4.5:1; the gold word on the page and the white word on both flashes at 3:1. AC-3: each `@font-face` has a same-site file that exists, `font-display: swap`, a licence file beside it, and each use falls back to `system-ui, sans-serif`; with stubbed layout sizes, `loadingdone` on `document.fonts` during a round sizes the word again, and ticks alone don't measure. `test/fake-window.ts` gets `fonts` (an `EventTarget`).
- `packages/web/public/fonts/archivo.woff2` and `OFL.txt`: unchanged from `@fontsource-variable/archivo` 6.0.1 (`archivo-latin-standard-normal.woff2`, `LICENSE`).
- `packages/web/src/word-size.ts` (no DOM): `sizeWord(text, space: { width; height }, measure: (line, size, stretch) => number): { size; lines; stretch }`. The largest whole-pixel size at 62% width whose greedy lines fit the height; then the breaks with the shortest widest line; then the widest stretch up to 125% that fits. Line height 0.8 for plain ASCII, about 1.2 for anything else, exported.
- `packages/web/src/word-fit.ts` (DOM): `clientWidth`, `clientHeight` and a hidden probe's `offsetWidth`, because the page can be turned by a transform. Measure only when the text, the space or the loaded fonts change. One `<span>` per line with a space between, so `textContent` stays the card. With no layout (0 x 0), only show the text.
- `packages/web/src/round-page.ts`: `tick` calls the fitter; fit at once on `resize` and `loadingdone`, never inside `turn`.
- `packages/web/src/style.css`: the font, the colours as custom properties, `color-scheme: dark`, page, buttons and flashes on every screen. `#start`, `#correct`, `#resume`, `#again` and `#save` are filled gold. The font and capitals only where `#app` has `data-screen`, so the tilt test takes the colours only.
- `packages/web/src/round.css`: the countdown, word and paused screens. `packages/web/src/decks.css`: colours only. No other stylesheet repeats a hex value.
- Docs: `packages/web/AGENTS.md`, `docs/setup.md` (AC-4). Not `index.html`, `vite.config.ts` or the root `AGENTS.md`.
- Before the PR: Playwright against `vite preview` at 844 x 390, 568 x 320 and 390 x 844 (turned both ways), with a 60-character word, `ÉCLAIR` and an emoji card. Look at every other screen once.

### Slice 2

- Tests: AC-5, with a saved deck whose buttons read Play, Share, Edit, Copy, Delete. `test/starter-decks.test.ts` (`my-decks` AC-8) expects Share last: change that order, and name it in the PR.
- `src/decks-page.ts`: heading `Chin <b>Up</b>`, class `play`, Share after Play. `src/round-page.ts`: a `name` option for the ready heading, and a scrolling wrapper round `#seen`. `src/app.ts`: pass `deck.name`.
- `src/decks.css`: panels, Play across two of three columns, fields. `src/round.css`: the score in two columns always, not by `orientation` (a turned page still reports portrait), on `#seen` inside the wrapper. Ready under 400 px high: a grid with the settings side by side. Ready upright: the heading scales and the page scrolls, for a 40-character name and the iPhone tip.
- AC-6 before the PR, also with a 40-character name, the iPhone tip and a long score. Send Sam the pictures.

### Slice 3

- After #74 merges: both change `index.html`. Tests: AC-7 (PNG header sizes), AC-8 (one real `vite build` to a temp directory).
- `packages/web/art/icon.svg` and `link.svg`: the face from the prototype's `brand.mjs` (style `d`). The background fills the square, with no rounded corners: phones cut their own. The font comes from `../public/fonts/archivo.woff2`. `icon.svg` also has `<view id="maskable" viewBox="-111 -82 733 733">`, which keeps the drawing inside the circle Android may cut (radius 40%), so its background reaches past that view.
- Rendered once with Chromium to `public/`: `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` (`icon.svg#maskable`) and `link.png` (1200 x 630), all opaque.
- `public/manifest.webmanifest`: `name` and `short_name` `Chin Up`, `start_url` `/`, `display` `standalone`, both colours `#18181c`, the three Android icons, the maskable one with `purpose` `maskable`.
- One tag block in `index.html`, keeping both `apple-mobile-web-app-*` tags: `icon` (the 192 px one), `apple-touch-icon`, `manifest`, `description`, `og:title`, `og:description`, `og:image` with its width and height. No `og:url`: a test-site link would then count as the public site's. The line: `A free party guessing game. Hold the phone to your forehead while friends shout clues.`
- Docs: `docs/setup.md` (AC-9), `packages/web/AGENTS.md` (the new files, how the pictures are made, and that slice 2's AC-6 was a live check).

### Answers to the plan's questions

- White on the old green `#2a9d3f` is 3.5:1, too low for the timer. Use a darker green, about `#1f8034`. Tell Sam.
- `data-long` and its two `my-decks` tests stay; only its CSS rule goes.
- The mock-ups and their scripts are in the project's files, `look/portfolio-colors.png` and `look/prototype/` (`d.css`, `brand.mjs`).

## Slices

| #   | State     | Branch                         | PR  |
| --- | --------- | ------------------------------ | --- |
| 1   | merged    | `claude/project-thread-f4liqb` | 76  |
| 2   | merged    | `claude/project-thread-f96aup` | 78  |
| 3   | in review | `claude/project-thread-hklrvt` |     |

## Next session

Start line: `Record AC-4 and AC-9 of docs/specs/look.md`, in a new session from latest main, once Sam has run them.

Now: branch `claude/project-thread-hklrvt`, nothing uncommitted, last `pnpm check` passed, next action: queue slice 3's PR when its checks are green. No slice is left to build.

Read: this file, the spec, and the `look` rows in `docs/setup.md`. AC-9 waits for slice 3 of `public-site`, which publishes the site that the link picture's address is on. When both pass, set the spec to `implemented` and delete this file.

Lessons: `data-long` has no effect on the page now, but two `my-decks` tests read it. In Playwright, `page.clock` and a wait for `#word` before `runFor` keep a round's screenshots steady; replace `navigator.clipboard` with a stub to see both share messages.
