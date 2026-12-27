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
- Slice 2 (AC-6, AC-10 in `decks-page.test.ts`; AC-9 in `deck-store.test.ts`):
  - `deck.ts` gains `copyName(name)`, which shortens the original so the result fits 40 characters. `deck-store.ts` gains replace by id, `deleteDeck` and `keepDecks(win)`, which hides every failure of `persist()`.
  - Edit, Copy and Delete on the player's decks only; Delete asks with `win.confirm`. Save first, then ask to keep the data. On reopening with decks, `navigator.storage.persisted()` decides the warning.
  - Long cards on the word screen: at `18vmin`, 60 characters touch the answer buttons on a 390 px phone, and a line without spaces runs off the edge. Shrink long cards and let them break.
  - Add a `Decks` link on the round's ready and score screens: full screen hides the browser's Back.
- Slice 3 (AC-7, AC-8 in `starter-decks.test.ts`): `src/starter-decks.ts` with fixed ids replaces `sample-deck.ts`; plain `/?round` plays Animals. Pack about ten words to a line. Ask Sam to read the words in the PR.

## Slices

| #   | State       | Branch                         | PR  |
| --- | ----------- | ------------------------------ | --- |
| 1   | in review   | `claude/project-thread-8nuku1` |     |
| 2   | not started |                                |     |
| 3   | not started |                                |     |

## Next session

Start line: `Build slice 2 of docs/specs/my-decks.md`, in a new session from latest main.

Now: slice 1 on branch `claude/project-thread-8nuku1` (base main), nothing uncommitted once its PR is open, last `pnpm check` passed, next action: queue the PR when its checks are green.

Read: this file, the spec, `packages/web/AGENTS.md`, the Lessons in `docs/handoffs/play-round.md`.

Lessons:

- `/` doesn't link to the decks. Until the address swap, open `/?decks` by hand.
- Each Play is a new page load, so an iPhone may ask for motion access again. Check it on a phone.
- Publish to `chinup-test` only after asking the thread or person checking it, and compare the live files with `dist`: the old page can be served for about 30 seconds.
