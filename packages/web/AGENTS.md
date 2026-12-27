# packages/web

The Chin Up web app: static TypeScript built with Vite. Today: a tilt test page at `/`, and a round played by tilt or buttons at `/?round`.

## Commands

- `pnpm --filter @ai-bootstrap/web dev` (or `build`, `test`, `typecheck`).

## Map

- `src/tilt.ts`: facing angle and correct/pass detector, no DOM.
- `src/permission.ts`: tilt permission, listener and status text.
- `src/word-direction.ts`: which way the page turns in an upright window, no DOM.
- `src/full-screen.ts`: hides the browser's address bar, where allowed. Call it inside a tap, after the tilt permission.
- `src/page.ts`: the tilt test page. `src/main.ts` picks the page by address.
- `src/round.ts`: round rules, no DOM. `src/round-page.ts`: its screens, with `src/round.css`. `src/settings.ts`: timer and pass settings, saved on the phone. `src/sample-deck.ts`: built-in words.
- `src/wake-lock.ts`: keeps the screen on in a round. `src/el.ts`: element helper for both pages.
- `public/_headers`: `noindex`, and `no-transform`, which stops Cloudflare adding its bot-check script to the page. `wrangler.jsonc`: the test Worker.

## Specs and tests

- `docs/specs/tilt-test.md`: `test/tilt.test.ts`, `test/permission.test.ts`, `test/page.test.ts`, `test/word-direction.test.ts`, `test/full-screen.test.ts`.
- `docs/specs/play-round.md`: `test/round.test.ts`, `test/round-page.test.ts`, `test/round-tilt.test.ts`, `test/settings.test.ts`. AC-10 is live (`docs/setup.md`).

## Gotchas

- The first `deviceorientation` event can have null angles. That is not a reading.
- With rotation lock on the window stays upright, so `style.css` turns `#app` (`data-turn`). Inside it, `vh`, `vw` and `env(safe-area-inset-*)` still mean the phone's edges: use `--page-height` and the edge variables. happy-dom does no layout, so check CSS in a real browser.
- Real tilt needs HTTPS and a tap, so check it on phones at the test address.
- Publishing: Claude uploads `dist` to the Worker `chin-up-test` (`chinup-test.samuelbush.me`) through the human's Cloudflare connection.
