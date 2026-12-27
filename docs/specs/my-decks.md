---
status: implemented # draft | approved | implemented | superseded
phase: product
packages: [web]
evidence-date: 2026-12-26
---

# my-decks: write, save and pick decks, with five to start from

## Problem

Players' own words are what make Chin Up different, and there is nowhere to put them yet. A new player also needs something fun to play before writing anything.

## Scope

**In:**

- A deck list to pick from: starter decks and the player's own.
- Writing a deck: a name, then one word or phrase per line, typed or pasted.
- Editing, copying and deleting the player's own decks.
- Saving in the phone's browser storage.
- Five starter decks of about 50 words: animals, food, jobs, places, act it out.

**Out:** (each item says where it goes instead)

- Sharing by link, and the reminder to keep a link as a backup → `share-deck`.
- Photos on cards and card styles → after launch.
- A public deck library → after launch.

## Behaviour

- Deck rules live in one domain module: names are 1 to 40 characters; each line is trimmed; blank lines and repeats (ignoring capitals) are dropped; a card is at most 60 characters; a deck has 5 to 200 cards.
- A deck that breaks a rule is not saved. The message names the problem, such as `Line 12 is longer than 60 characters`, and the typed text stays.
- Card text is always shown as plain text, never as HTML.
- Starter decks can be played and copied, not edited or deleted. A copy is an ordinary deck named `<name> copy`.
- Deleting asks once first.
- The deck list and the editor follow the phone's direction. They are never turned sideways, so the keyboard lines up with the page.
- On save, the page asks the browser to keep its data (`navigator.storage.persist()`) where that exists. If the browser says no or can't, the deck list shows `This phone may delete decks if you don't open Chin Up for a week.`
- If the phone refuses to save, the page says `Couldn't save on this phone` and keeps the text on screen. If saved data can't be read, it is left as it is, starter decks still work, and the page says so.

## Acceptance criteria

- **AC-1:** Given pasted text with blank lines, extra spaces and repeats in different capitals, when it is read as a deck, then the cards are trimmed, in order, and each appears once. — `packages/web/test/deck.test.ts`
- **AC-2:** Given 4 cards, 201 cards, an empty name, a 41-character name or a 61-character line, when the deck is checked, then it is refused with a message naming that problem. — `packages/web/test/deck.test.ts`
- **AC-3:** Given a saved deck, when the page is reopened, then the deck is listed with the same name and cards, and a round uses its words. — `packages/web/test/decks-page.test.ts`
- **AC-4:** Given storage that throws on save, or holds unreadable data, when a deck is saved or the list opens, then the message shows, the typed text or the stored data is unchanged, and the built-in decks can still be played. — `packages/web/test/deck-store.test.ts`
- **AC-5:** Given a card `<img src=x onerror=alert(1)>`, when it is listed and played, then those characters show as text and no image element exists. — `packages/web/test/decks-page.test.ts`
- **AC-6:** Given two saved decks, when one is edited, one is copied and the copy is deleted after confirming, then only the edited deck changed and both originals remain. — `packages/web/test/decks-page.test.ts`
- **AC-7:** Given the five starter decks, when they are checked, then each passes the deck rules and has 45 to 60 cards. — `packages/web/test/starter-decks.test.ts`
- **AC-8:** Given a starter deck, when it is opened, then it can be played and copied, and has no edit or delete control. — `packages/web/test/starter-decks.test.ts`
- **AC-9:** Given a browser that agrees to keep the data, when a deck is saved, then no warning shows; given one that refuses, fails or has no such feature, then the deck is still saved and the list shows the one-week warning. — `packages/web/test/deck-store.test.ts`
- **AC-10:** Given an upright window, when the deck list or the editor shows, then the page is not turned. — `packages/web/test/decks-page.test.ts`

## Slices

| #   | ACs                          | What ships                                                                               | Est. core lines |
| --- | ---------------------------- | ---------------------------------------------------------------------------------------- | --------------- |
| 1   | AC-1, AC-2, AC-3, AC-4, AC-5 | Walking skeleton: write a deck, save it, find it again and play it.                      | 390             |
| 2   | AC-6, AC-9, AC-10            | Looking after saved decks: edit, copy, delete, and a warning if the phone may drop them. | 220             |
| 3   | AC-7, AC-8                   | The five starter decks. Most of the lines are words.                                     | 330             |

## Open questions

Each has a default answer that applies if nobody answers.

- **How do we handle iPhones deleting saved decks?** → default: A.

  | Option                                                                  | Basis    | Evidence                                                                                                                            | Source                                                                                            |
  | ----------------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
  | **A. Ask the browser to keep them, and warn if it won't (recommended)** | practice | Safari deletes a site's saved data after seven days of Safari use without a visit. A site can ask to be exempt, but Safari decides. | https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria |
  | B. Tell players to add Chin Up to the Home Screen                       | practice | Home Screen apps are not expected to lose data. It is an extra step for each player.                                                | https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/                          |
  | C. Say nothing                                                          | judgment | Least to build, but players could lose decks without knowing why.                                                                   |                                                                                                   |

- **How big can a deck be?** → default: A.

  | Option                                                     | Basis    | Evidence                                                                        | Source |
  | ---------------------------------------------------------- | -------- | ------------------------------------------------------------------------------- | ------ |
  | **A. 5 to 200 cards of up to 60 characters (recommended)** | judgment | Enough for many rounds, and keeps shared links usable. `share-deck` tests that. |        |
  | B. No limit                                                | judgment | Freer, but a very big deck makes a link that apps may cut off.                  |        |

- **Who writes the starter decks?** → default: A.

  | Option                                                                         | Basis    | Evidence                                              | Source |
  | ------------------------------------------------------------------------------ | -------- | ----------------------------------------------------- | ------ |
  | **A. Claude drafts them and Sam reads them in the pull request (recommended)** | judgment | About 250 words, quick to read and change.            |        |
  | B. Sam writes them                                                             | judgment | More personal, but it takes Sam's time before launch. |        |

## Decisions

Product-owner decisions, dated.

- 2026-12-25: decks are plain words, saved on the phone with no accounts. The starter decks are family friendly: animals, food, jobs, places, act it out.
- 2026-12-27: spec approved by Sam, with the default for each open question above. Claude opens the slice pull requests without asking each time; Sam decides every merge.

## Dependencies

- `play-round`, slices 1 and 2 (the second decides which screens turn).

## Live procedure results

None needed. As an extra check, Sam was asked on 2026-12-27 to write and play a deck on a phone at chinup-test.samuelbush.me/?decks, and reported that it works well. The phone was not named, and whether each Play asks for motion access again was not answered.
