---
spec: docs/specs/share-deck.md
---

# share-deck: handoff

## Plan

Reviewed 2026-12-27 by the main session. Tests are in `packages/web/test/`, all unit tier, under `describe("share-deck")`. Slice 1: AC-1 and AC-3 in `deck-link.test.ts`, AC-2 and AC-4 in `share-page.test.ts`.

- **Address:** `<origin><path>?decks#deck=<packed>`. `app.ts` opens the preview for any non-empty `#…`, at any address: links survive the address swap, and one cut inside `#deck=` still says it is damaged. It also reloads on `hashchange` to a non-empty hash, because a link opened in a tab already showing the app doesn't load the page again.
- **Packed form:** `<format>.<base64url data>.<checksum>`. Format 1 is compressed (`deflate`), 2 is not. The data is the name and the cards, one to a line, in UTF-8, which `readDeck` takes. The checksum (FNV-1a, base 36, over `<format>.<data>`) catches a cut or altered link; it is not security.
- **Limit:** unpacking counts bytes chunk by chunk and cancels over 64 KB, in both formats.
- `src/deck-link.ts`: `seal(format, data)`, `packDeck(deck)`, `unpackDeck(packed)` (`null` for any failure), `deckLink(win, deck)`, `shareLink(win, name, link)` giving `shared`, `copied` or `failed`. A closed share sheet counts as shared; any other share error copies instead.
- **Share runs inside the tap.** Each deck is packed when the list is drawn, and its Share button is disabled until the link is ready. The sample deck has no Share button.
- The result shows in the list's `#message`: `Link copied`, or a read-only input `#link` with the link.
- `src/share-page.ts`: `mountShared(root, win)`, screen `shared`, never turned, buttons `#save` and `#discard`. Save adds a deck, clears the address with `replaceState` to `?decks`, then shows the list and asks the browser once to keep the decks. If the phone refuses, the preview stays with `Couldn't save on this phone`. A damaged link shows the spec's message and a `Decks` link.
- Slice 2 (AC-6, AC-7 in `share-page.test.ts`): a check for over 2,000 characters in `deck-link.ts`, its note after Share whichever way the link went, and `Keep a backup link` in the list after any save, using slice 1's Share button. `saveDeck` returns only a boolean, so choose how the list learns which deck was saved. Use a varied deck for AC-6: repeated text compresses under the limit.

## Slices

| #   | State       | Branch                         | PR  |
| --- | ----------- | ------------------------------ | --- |
| 1   | in review   | `claude/project-thread-qlzq0v` |     |
| 2   | not started |                                |     |

## Next session

Start line: `Build slice 2 of docs/specs/share-deck.md`, in a new session from latest main.

Now: slice 1 on branch `claude/project-thread-qlzq0v` (base main), nothing uncommitted once its PR is open, last `pnpm check` passed, next action: queue the PR when its checks are green.

Read: this file, the spec, `packages/web/AGENTS.md`, the Lessons in `docs/handoffs/my-decks.md`.

Lessons:

- `share(deck)` in `decks-page.ts` makes the Share button and shows its result; slice 2 reuses it. A real browser needs https or localhost for the clipboard.
- The message app's preview of a link shows the page title, still "Chin Up tilt test". Fix it with the address swap.
