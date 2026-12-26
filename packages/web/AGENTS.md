# packages/web

The Chin Up web app: static TypeScript built with Vite. Today it is one tilt test page.

## Commands

- `pnpm --filter @ai-bootstrap/web dev` (or `build`, `test`, `typecheck`).

## Map

- `src/tilt.ts`: facing angle and correct/pass detector, no DOM.
- `src/permission.ts`: tilt permission, listener and status text.
- `src/page.ts`: the page. `src/main.ts` mounts it.
- `public/_headers`: `noindex`, and `no-transform`, which stops Cloudflare adding its bot-check script to the page. `wrangler.jsonc`: the test Worker.

## Specs and tests

- `docs/specs/tilt-test.md`: `test/tilt.test.ts`, `test/permission.test.ts`, `test/page.test.ts`.

## Gotchas

- The first `deviceorientation` event can have null angles. That is not a reading.
- Real tilt needs HTTPS and a tap, so check it on phones at the test address.
- Publishing: Claude uploads `dist` to the Worker `chin-up-test` (`chinup-test.samuelbush.me`) through the human's Cloudflare connection.
