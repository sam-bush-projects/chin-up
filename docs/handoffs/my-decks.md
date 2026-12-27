---
spec: docs/specs/my-decks.md
---

# my-decks: handoff

## Plan

Reviewed 2026-12-27 by the main session. Tests are in `packages/web/test/`, all unit tier, under `describe("my-decks")`.

- **Addresses:** `/` stays the tilt test and `/?round` the sample deck, until tilt-test AC-5 and AC-7 are recorded. `/?decks` is the list and editor. `/?round&deck=<id>` plays a saved deck; an unknown id shows the list.
- **Play is a link, not an in-page swap.** `mountRound` never removes its `resize`, `visibilitychange` and tilt listeners, so a list on the same page load would be turned sideways.
- Slice 1 (AC-1, AC-2 in `deck.test.ts`; AC-4 in `deck-store.test.ts`; AC-3, AC-5 in `decks-page.test.ts`). No change to `round-page.ts`.
  - `src/deck.ts` holds the rules, `src/deck-store.ts` the saved list (key `chin-up-decks`), `src/decks-page.ts` the list and editor, `src/app.ts` the address choice. `test/open-app.ts` opens the app at an address and plays a round.
  - `loadDecks` gives `null` for data it can't read. `saveDeck` then refuses, so that data is never overwritten.
- Slice 2 (AC-6, AC-10 in `decks-page.test.ts`; AC-9 in `deck-store.test.ts`). Details added 2026-12-27 by the main session:
  - `deck.ts` gains `copyName(name)`: `<name> copy`, with the original shortened by whole characters so the result fits 40.
  - `deck-store.ts`: `saveDeck(win, deck, id?)` replaces the deck with that id in place, and adds it if it is gone. `deleteDeck(win, id): boolean`. `keepDecks(win): Promise<boolean>` calls `navigator.storage.persist()`, `decksKept(win): Promise<boolean>` calls `persisted()`; a missing API, a throw and a rejection all give `false`.
  - `decks-page.ts`: buttons with classes `edit`, `copy` and `delete` on the player's decks only, not on the sample. Edit opens the same editor, filled in. Delete asks with `win.confirm`, naming the deck. A copy or delete the phone refuses shows `Couldn't save on this phone` in the list's `message`.
  - The one-week warning is its own element, id `warning`, empty unless needed. Every save, a copy included, asks to keep the data after saving, inside the tap. Opening the list otherwise with decks of the player's own checks `decksKept`, without asking. No decks, no warning.
  - Neither screen sets `data-turn`, whatever the window's shape, a resize or a tilt reading.
  - Long cards on the word screen: at `18vmin`, 60 characters touch the answer buttons on a 390 px phone, and a line without spaces runs off the edge. `round-page.ts` sets `data-long` on `#word` for a card of more than 20 characters, and removes it otherwise, the countdown included; `style.css` shows those smaller, centres the text and lets it break, short cards too. Check 60 characters, with and without spaces, in a real browser.
  - A `Decks` link, id `to-decks`, to `?decks` on the round's ready and score screens: full screen hides the browser's Back.
  - Also a test, named for AC-2 in `decks-page.test.ts`, that the editor refuses a bad deck, shows the message, keeps the typed text and saves nothing.
- Slice 3 (AC-7, AC-8 in `starter-decks.test.ts`): `src/starter-decks.ts` with fixed ids replaces `sample-deck.ts`; plain `/?round` plays Animals. Pack about ten words to a line. Ask Sam to read the words in the PR.

## Slices

| #   | State       | Branch                         | PR  |
| --- | ----------- | ------------------------------ | --- |
| 1   | merged      | `claude/project-thread-8nuku1` | #56 |
| 2   | in review   | `claude/project-thread-ejq6pp` |     |
| 3   | not started |                                |     |

## Next session

Start line: `Build slice 3 of docs/specs/my-decks.md`, in a new session from latest main.

Now: slice 2 on branch `claude/project-thread-ejq6pp` (base main), nothing uncommitted once its PR is open, last `pnpm check` passed, next action: queue the PR when its checks are green.

Read: this file, the spec, `packages/web/AGENTS.md`, the Lessons in `docs/handoffs/play-round.md`.

Lessons:

- `/` doesn't link to the decks. Until the address swap, open `/?decks` by hand.
- Each Play is a new page load, so an iPhone may ask for motion access again. Check it on a phone.
- Publish to `chinup-test` only after asking the thread or person checking it, and compare the live files with `dist`: the old page can be served for about 30 seconds.
- `openApp` in `test/open-app.ts` takes a fake `navigator.storage`; `named(name)` finds a deck and `press(name, "copy")` taps its button.
- `entry()` in `decks-page.ts` takes extra buttons: a starter deck needs Copy only. Its AC-6 test says the sample deck has no buttons, so slice 3 changes that line.
- The ready screen only just fits a 568 x 320 px phone on its side. Check it there before adding a row.
