---
status: implemented # draft | approved | implemented | superseded
phase: product
packages: [web]
evidence-date: 2026-12-26
---

# share-deck: send a deck to a friend as a link

## Problem

A deck lives on one phone, so a friend can't play it, and it is lost if the browser clears its storage. Players need to pass a deck on and keep a backup, without accounts or a server.

## Scope

**In:**

- A Share button that makes a link holding a full copy of the deck.
- Opening such a link: a preview, then save or not.
- Clear messages for damaged and very long links.
- A reminder to keep the link as a backup.

**Out:** (each item says where it goes instead)

- Links that update when the deck changes → not planned: send a new link.
- Short links, which need a server → after launch, if long links prove a problem.
- A public deck library → after launch.

## Behaviour

- The deck is packed after the `#` of the link, so the browser does not send it to the web server. The packed data starts with a format number, so old links can still be read if the format changes.
- The deck is compressed where the browser can, and packed uncompressed where it can't. Both kinds open everywhere the needed browser feature exists.
- Share opens the phone's share sheet, or copies the link where there is none and says `Link copied`.
- Opening a link shows the deck's name, card count and every card as plain text, with Save and Don't save. Nothing is saved before Save. Saving always adds a new deck and never replaces one. The deck data then leaves the address bar.
- An opened deck must pass the `my-decks` rules. Unpacking stops at 64 KB, so a hostile link can't fill the phone's memory. Any failure shows `This link is damaged or incomplete. Ask for a new one.`
- A link over 2,000 characters still works, with the note `This link is long. Some apps may cut it off.`
- After any save, new or edited, the page offers `Keep a backup link`, which does the same as Share. A link is a copy, so an edited deck needs a new one.
- The preview follows the phone's direction, like the deck list.

## Acceptance criteria

- **AC-1:** Given a deck with accents, emoji and non-Latin letters, when it is packed and unpacked, compressed and uncompressed, then the name and every card are identical. — `packages/web/test/deck-link.test.ts`
- **AC-2:** Given a shared link, when it is opened, then the preview shows every card and nothing is stored; when Save is tapped, then one new deck is stored, existing decks are unchanged and the address has no deck data. — `packages/web/test/share-page.test.ts`
- **AC-3:** Given a link that is cut short, altered, in an unknown format, breaks a deck rule, or unpacks to more than 64 KB, when it is opened, then the damaged-link message shows and nothing is stored. — `packages/web/test/deck-link.test.ts`
- **AC-4:** Given a phone with no share sheet, when Share is tapped, then the link is copied and `Link copied` shows; given copying fails too, then the link shows on screen to copy by hand. — `packages/web/test/share-page.test.ts`
- **AC-5 (live procedure):** Given the test address, when Sam shares a 50-card deck from one phone to another by text message, then the second phone's preview shows all 50 cards. — results recorded below.
- **AC-6:** Given a deck whose link is over 2,000 characters, when Share is tapped, then the long-link note shows and the link still opens. — `packages/web/test/share-page.test.ts`
- **AC-7:** Given a new or edited deck, when it is saved, then `Keep a backup link` shows and gives a link to the deck as just saved; when it is ignored, then the deck is still saved. — `packages/web/test/share-page.test.ts`

## Slices

| #   | ACs                          | What ships                                                                     | Est. core lines |
| --- | ---------------------------- | ------------------------------------------------------------------------------ | --------------- |
| 1   | AC-1, AC-2, AC-3, AC-4, AC-5 | Walking skeleton: share a deck, open it on another phone, preview and save it. | 380             |
| 2   | AC-6, AC-7                   | The long-link note and the backup link offered after a save.                   | 100             |

## Open questions

Each has a default answer that applies if nobody answers.

- **Can a friend play a shared deck without saving it?** → default: A.

  | Option                                                                    | Basis    | Evidence                                                                        | Source |
  | ------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------- | ------ |
  | **A. Not in the first version: save, play, then delete it (recommended)** | judgment | One way into a round, so less to build and test before launch.                  |        |
  | B. Yes, a Play button on the preview                                      | judgment | One tap fewer for the friend. It can be added later without breaking old links. |        |

- **When does the long-link note show?** → default: A.

  | Option                                     | Basis    | Evidence                                                           | Source |
  | ------------------------------------------ | -------- | ------------------------------------------------------------------ | ------ |
  | **A. Over 2,000 characters (recommended)** | judgment | A cautious guess, until a real app is seen cutting a shorter link. |        |
  | B. Never                                   | judgment | Less to build, but a cut link then fails with no hint why.         |        |

## Decisions

Product-owner decisions, dated.

- 2026-12-25: decks are shared by link only. The friend sees a preview and chooses whether to save.
- 2026-12-27: spec approved by Sam, with the default for each open question above. Claude opens the slice pull requests without asking each time; Sam decides every merge.

## Dependencies

- `my-decks`, slice 1.

## Live procedure results

- AC-5: passed 2026-12-27 at chinup-test.samuelbush.me. Asked to share a 50-card deck from one phone to another by text message and check the preview, Sam reported "Share works". The phone models were not given.
