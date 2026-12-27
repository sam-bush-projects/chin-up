# packages/web

The Chin Up web app: static TypeScript built with Vite. Today: a tilt test page at `/`, and a round played with buttons at `/?round`.

## Commands

- `pnpm --filter @ai-bootstrap/web dev` (or `build`, `test`, `typecheck`).

## Map

- `src/tilt.ts`: facing angle and correct/pass detector, no DOM.
- `src/permission.ts`: tilt permission, listener and status text.
- `src/page.ts`: the tilt test page. `src/main.ts` picks the page by address.
- `src/round.ts`: round rules, no DOM. `src/round-page.ts`: its screens, with `src/round.css`. `src/sample-deck.ts`: built-in words.
- `public/_headers`: `noindex`, and `no-transform`, which stops Cloudflare adding its bot-check script to the page. `wrangler.jsonc`: the test Worker.

## Specs and tests

- `docs/specs/tilt-test.md`: `test/tilt.test.ts`, `test/permission.test.ts`, `test/page.test.ts`.
- `docs/specs/play-round.md`: `test/round.test.ts`, `test/round-page.test.ts`.

## Gotchas

- The first `deviceorientation` event can have null angles. That is not a reading.
- Real tilt needs HTTPS and a tap, so check it on phones at the test address.
- Publishing: Claude uploads `dist` to the Worker `chin-up-test` (`chinup-test.samuelbush.me`) through the human's Cloudflare connection.
