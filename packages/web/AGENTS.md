# packages/web

The Chin Up web app: static TypeScript built with Vite. Today: a round played by tilt or buttons at `/?round`, a tilt test page at `/?tilt`, and decks at `/` (also `/?decks`): five starter decks (play, copy) and the player's own (write, save, pick, edit, copy, delete, share by link). A shared link opens a preview of the deck. `/?privacy` is the privacy note.

## Commands

- `pnpm --filter @ai-bootstrap/web dev` (or `build`, `test`, `typecheck`).
- `build` makes the test site's files: `noindex`. `build --mode public` makes the public site's: no `noindex`.

## Map

- `src/tilt.ts`: facing angle and correct/pass detector, no DOM.
- `src/permission.ts`: tilt permission, listener and status text.
- `src/word-direction.ts`: which way the page turns in an upright window, no DOM.
- `src/full-screen.ts`: hides the browser's address bar, where allowed. Call it inside a tap, after the tilt permission. It does nothing in the Home Screen app, so Chrome's full-screen notice never shows there.
- `src/home-screen.ts`: was the page opened from its Home Screen icon?
- `src/iphone-tip.ts`: the ready screen's Home Screen tip, on an iPhone only, with the steps for the browser it is in.
- `src/page.ts`: the tilt test page. `src/app.ts` picks the page by address (no `?round`, `?tilt`, `?privacy` or `#…` opens the deck list); `src/main.ts` only calls it. `/?round` plays the Animals deck. `/?round&deck=<id>` plays a starter deck or a saved one; an unknown id shows the list.
- `src/visits.ts`: Cloudflare's visit counter. `src/app.ts` adds it only in a public build, on a page that opens on the deck list. `src/privacy-page.ts`: the note at `/?privacy`; keep it true to what is collected.
- `src/deck.ts`: deck rules, no DOM. `src/deck-store.ts`: decks saved on the phone, and asking the browser to keep them. `src/decks-page.ts`: the list and editor, with `src/decks.css`. Each deck is a panel, with Play (`.play`) first and largest. It is never turned, so Play is a link to a new page load: `mountRound` never removes its listeners.
- `src/deck-link.ts`: a deck packed into a link (`?decks#deck=…`), when it counts as long, and the share sheet or clipboard, no DOM. `src/share-page.ts`: the preview of a shared deck. Any non-empty `#…` opens it.
- `src/word-size.ts`: how big the word can be, and its lines, no DOM. `src/word-fit.ts`: draws it so, measuring in a hidden `#probe`.
- `src/sw.ts`: the service worker's events, for offline play. `src/offline-store.ts`: its rules, no DOM: a whole version or none, what it answers, what it keeps (its own version and the one before), and storing again what the browser cleared. A page of the version before gets its own hashed files, but the new copy of a file with a fixed name (font, icons, manifest). Only `sw.ts` imports it: a shared chunk would put an `import` in `sw.js`, a classic script. `src/app.ts` registers `/sw.js`.
- `src/style.css`: the font and the colours (custom properties; no other stylesheet repeats a hex value). The tilt test takes the colours only: font rules need `#app[data-screen]`.
- `public/fonts/`: Archivo from `@fontsource-variable/archivo` 6.0.1, unchanged, with its licence.
- `art/icon.svg`, `art/link.svg`: the drawings of the Home Screen icon and the link picture. `public/*.png` are renders of them; `public/manifest.webmanifest` names the Android icons and makes the icon open the deck list, wherever it was added; the tags are in `index.html`.
- To render again: open each SVG by `file://` in Playwright's Chromium (scale 1), wait for `document.fonts.ready`, screenshot: `icon.svg` at 180 (`apple-touch-icon`), 192 and 512 (`icon-*`), `icon.svg#maskable` at 512 (`icon-maskable-512`), `link.svg` at 1200 x 630.
- `src/round.ts`: round rules, no DOM. `src/round-page.ts`: its screens, with `src/round.css`. `src/settings.ts`: timer and pass settings, saved on the phone. `src/starter-decks.ts`: the five starter decks. Keep their ids: Play links use them.
- `src/wake-lock.ts`: keeps the screen on in a round. `src/el.ts`: element helper for every page.
- `vite.config.ts`: writes `_headers`, always with `no-transform`, which stops Cloudflare adding its bot-check script to the page. Unless the mode is `public`, it adds `noindex` as a header and a meta tag. Builds `src/sw.ts` as `sw.js`, and writes its first line: the files to store, with their fingerprints. All of the build is stored but `_headers`, `link.png`, `fonts/OFL.txt`, `sw.js` and dotfiles.
- `wrangler.jsonc`: the top level is the test Worker `chin-up-test`; `env.public` is the public Worker `chin-up`.
- `.github/workflows/publish.yml`: publishes both.

## Specs and tests

- `docs/specs/tilt-test.md`: `test/tilt.test.ts`, `test/permission.test.ts`, `test/page.test.ts`, `test/word-direction.test.ts`, `test/full-screen.test.ts`.
- `docs/specs/play-round.md`: `test/round.test.ts`, `test/round-page.test.ts`, `test/round-tilt.test.ts`, `test/round-notice.test.ts`, `test/settings.test.ts`. AC-10 and AC-15 were live checks, with results in the spec.
- `docs/specs/my-decks.md`: `test/deck.test.ts`, `test/deck-store.test.ts`, `test/decks-page.test.ts`, `test/starter-decks.test.ts`, with the helper `test/open-app.ts`.
- `docs/specs/iphone-tip.md`: `test/iphone-tip.test.ts`. AC-4 and AC-6 are live (`docs/setup.md`).
- `docs/specs/share-deck.md`: `test/deck-link.test.ts`, `test/share-page.test.ts`. AC-5 is live (`docs/setup.md`).
- `docs/specs/public-site.md`: `test/public-site.test.ts`, `test/publish-config.test.ts`. AC-6 and AC-7 were live checks, with results in the spec.
- `docs/specs/offline.md`: `test/offline.test.ts`, which builds the site four times and runs the built `sw.js`. AC-6 and AC-7 were live checks, with results in the spec.
- `docs/specs/look.md`: `test/word-size.test.ts`, `test/look.test.ts`. AC-4, AC-6 and AC-9 were live checks, with results in the spec.
- `docs/specs/visit-counts.md`: `test/visit-counts.test.ts`, which builds the site twice. AC-5 and AC-6 were live checks, with results in the spec.

## Gotchas

- The first `deviceorientation` event can have null angles. That is not a reading.
- With rotation lock on the window stays upright, so `style.css` turns `#app` (`data-turn`). Inside it, `vh`, `vw` and `env(safe-area-inset-*)` still mean the phone's edges: use `--page-height` and the edge variables. happy-dom does no layout, so check CSS with Playwright against `vite preview`; `page.clock` plays a 60-second round in an instant.
- `vite preview` and the published sites run the worker, so an opened page is stored. In Playwright use a fresh context, or `serviceWorkers: "block"`. A change shows on the second page opened. `vite dev` has no worker. To swap builds under `vite preview`, give each `sw.js` its own modified time: it answers "not modified" by size and time, and every `sw.js` is the same size.
- Real tilt needs HTTPS and a tap, so check it on phones at the test address.
- Tests don't show what a phone's browser puts around the page. When a spec changes a screen, its live check names the cases that matter: rotation lock on and off, the address bar, Chrome's full-screen notice, the Home Screen icon, and a link opened inside another app such as Messenger.
- The starter decks use American English (Sam, 2026-12-27).
- Headless Chromium refuses `DeviceOrientationEvent.requestPermission`. To test tilt there, replace it with one that answers `granted`.
- After a change to `vitest.config.ts` or the test setup, run `pnpm test:e2e` before the push. The harness drills run `pnpm check` in a copy whose `node_modules` is a folder of links, where Vite once refused to load the network guard (`server.fs.strict: false` fixed it).
- Publishing: a merge to `main` publishes the test site (`chinup-test.samuelbush.me`). Only a human running `publish` on `main` publishes `chinup.samuelbush.me`. Claude no longer uploads by hand. A new or changed Cloudflare token is unproven until a `publish` run with it is green. The old page can be served for about 30 seconds after, so compare the live files with that commit's build. A merge changes the test site at once: ask first if someone is testing there.
- The ready screen scrolls if a long deck name or the iPhone tip makes it too tall. Under 400 px high its settings sit side by side, so a short name fits a 568 x 320 px phone. Check it there before adding a row.
- The score's two columns don't use `orientation`: a turned page still reports portrait. `#results` scrolls, not `#seen`, or the columns would overflow sideways.
