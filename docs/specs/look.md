---
status: implemented # draft | approved | implemented | superseded
phase: product
packages: [web]
evidence-date: 2026-12-27
---

# look: bold colours, one huge word, an icon and a link picture

## Problem

The game is plain black on white. The word on the player's forehead is small: on a phone 390 px wide its capitals are about a third of an inch tall, and friends read it from across a room. The Home Screen icon has no picture, and a texted link shows none either.

## Scope

**In:**

- One style on every screen: deck list, editor, shared deck, ready, countdown, word, paused, score.
- The word as large as its space allows.
- The name Chin Up at the top of the deck list, and the deck's name on the ready screen.
- A Home Screen icon for iPhone and Android, and a title, description and picture for a texted link.

**Out:** (each item says where it goes instead)

- Sounds and new animations → a later spec, if players ask.
- A picture per shared deck → not possible today: the deck is after the `#`, which browsers never send to a server.
- Playing offline → an offline spec, which must also store the fonts and icons added here.
- The tilt test at `/?tilt` → takes the colours only. It is a diagnostic page.
- Publishing → `public-site`.

## Behaviour

- **Colours**, from <https://samuelbush.me>: background `#18181c`, panels `#2b2b30`, gold `#eece1a`, text `#fff` and `#d8d8dc`, text on gold `#222`. The main button on each screen is filled gold; the others have a gold outline. The word is gold, and white during the green or red flash. In `Chin Up`, `Up` is gold, like the surname on the portfolio.
- **The word:** it is drawn at the largest size at which all of it fits between the bar and the buttons. It breaks only between words. One very long word gets smaller; it is never cut or split. The size is worked out again when the word, the window or the loaded font changes.
- **After an answer:** the screen still flashes green or red for 0.6 seconds, and the next word stays readable on both.
- **Deck list:** `Chin Up` replaces the heading `Decks`. Play is the largest button on each deck. Share comes next to it, then Edit, Copy and Delete.
- **Ready screen:** shows the deck's name in place of `Chin Up`.
- **Score:** on a phone held sideways, the words are in two columns. Each still says Correct, Passed or Time ran out, so colour is never the only sign.
- **Fonts:** come from the site itself. Until one loads, or if it never does, the phone's own font shows and the game works. Letters the font lacks use the phone's own font.
- **Icon and link:** adding the game to the Home Screen shows the icon, with the name Chin Up. A texted link shows the name and the picture, and one line about the game in apps that show one. The picture holds only the drawing and the name, because Apple advises against text in it. The picture's address is on the public site, so it shows only once that site is published.

## Acceptance criteria

- **AC-1:** Given a space and a word, when the size is worked out, then the word fits inside at that size and not at one pixel more, and lines break only between words; given one word too long for the space at the usual size, then it gets smaller and stays whole. — `packages/web/test/word-size.test.ts`
- **AC-2:** Given the style's colours, when each text and background pair is compared, then text is at least 4.5:1, and the huge word is at least 3:1 on its own background, on the green and on the red. — `packages/web/test/look.test.ts`
- **AC-3:** Given the stylesheets, when they are read, then every font comes from the site itself, has its licence in the repo, and shows the phone's own font while it loads; given the font loads during a round, then the word's size is worked out again. — `packages/web/test/look.test.ts`
- **AC-4 (live procedure):** Given the test address, when Sam starts a round on a phone and someone reads the word from 10 feet away, then they can read `Penguin` and `Riding a roller coaster`. — results recorded below.
- **AC-5:** Given the deck list, when it opens, then its heading is `Chin Up` and Play is the first button on each deck; given `/?round&deck=food`, then the ready screen's heading is `Food`. — `packages/web/test/look.test.ts`
- **AC-6 (live procedure):** Given `vite preview`, when Claude opens every screen with Playwright at 390 x 844, 844 x 390 and 568 x 320 px, then no text or button is cut off or overlaps another, except lists that scroll. The pictures go to Sam with the pull request. — results recorded below.
- **AC-7:** Given the page's HTML and its manifest, when they are read, then they name a 180 px iPhone icon and 192 px and 512 px Android icons, each file exists at that size, and the app's name is `Chin Up`. — `packages/web/test/look.test.ts`
- **AC-8:** Given the page's HTML, when it is read, then it has a link title `Chin Up`, a description, and a 1200 x 630 px picture at `https://chinup.samuelbush.me/`, and that file exists in the build. — `packages/web/test/look.test.ts`
- **AC-9 (live procedure):** Given the public site is published, when Sam adds it to the Home Screen on an iPhone and an Android phone and texts the link to someone, then the icon and the link picture show, both with the name Chin Up. — results recorded below.

## Slices

| #   | ACs                    | What ships                                                                              | Est. core lines |
| --- | ---------------------- | --------------------------------------------------------------------------------------- | --------------- |
| 1   | AC-1, AC-2, AC-3, AC-4 | Walking skeleton: a round in the new style, with the word as large as it can be.        | 300             |
| 2   | AC-5, AC-6             | The deck list, editor, shared deck, ready and score screens in the same style.          | 280             |
| 3   | AC-7, AC-8, AC-9       | The Home Screen icon and the link picture. Both are the same drawing and one tag block. | 120             |

## Open questions

Each has a default answer that applies if nobody answers. Heights below are of the capital P in `Penguin`, measured in the mock-ups at 844 x 390 px, at 153 px to the inch (a 460 ppi iPhone).

- **Which lettering goes with the portfolio's colours?** → default: A.

  | Option                                                                                       | Basis              | Evidence                                                                                                                                                         | Source                                        |
  | -------------------------------------------------------------------------------------------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
  | **A. Archivo, extra bold; the word in capitals, stretched to fill the screen (recommended)** | practice, judgment | The P is 1.10 in tall at 11.4:1 contrast. The US sign standard asks for 1.13 in at 10 feet. The font comes in widths, so short words widen and long ones narrow. | https://www.access-board.gov/ada/chapter/ch07 |
  | B. The phone's own font, as the portfolio uses                                               | judgment           | Nothing to download and closest to the portfolio, but it has no narrow width, so long words get smaller.                                                         |                                               |

- **What is the icon?** → default: A.

  | Option                                                          | Basis    | Evidence                                                                    | Source |
  | --------------------------------------------------------------- | -------- | --------------------------------------------------------------------------- | ------ |
  | **A. A smiling face with a card on its forehead (recommended)** | judgment | Shows how the game is played, and still reads at icon size in the mock-ups. |        |
  | B. The letters `CU`                                             | judgment | Simpler, but says nothing about the game.                                   |        |

## Decisions

Product-owner decisions, dated.

- 2026-12-27: Sam saw three styles (big and yellow, party at night, sticky notes) and chose "None of these yet".
- 2026-12-27: Sam asked for the colours of the portfolio site: "Match my portfolio site color scheme". Read from the stylesheet of <https://samuelbush.me> that day; the Behaviour section lists them.
- 2026-12-27: spec approved by Sam from a picture of every screen in those colours (chose "Approve it"), with the default for each open question above.

## Dependencies

- `play-round`, `my-decks` and `share-deck`, all implemented. `public-site` slice 2 also changes `index.html` and the build: merge whichever is second on top of the first. AC-9 needs its slice 3.
- `play-round` and `my-decks` tests that read the headings `Chin Up` (ready) and `Decks` change with AC-5.
- Font: Archivo, SIL Open Font License 1.1, about 100 KB.
- Contrast minimums, 4.5:1 and 3:1 for large text: <https://w3.org/WAI/WCAG22/Understanding/contrast-minimum.html>.
- The iPhone icon tag: <https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html>. Android's 192 px and 512 px icons: <https://web.dev/articles/add-manifest>.
- Link pictures in Messages: <https://developer.apple.com/documentation/technotes/tn3156-create-rich-previews-for-messages>.

## Live procedure results

- 2026-12-27, AC-6, `vite preview` on slice 2 with Playwright (Chromium) at 390 x 844, 844 x 390 and 568 x 320 px: pass. Opened: deck list (with a saved deck, a 40-character name, the backup button, and a share link copied and not copied), editor (empty, filled, refused), shared deck, damaged link, ready (short and 40-character names, with and without the iPhone tip), countdown, word, paused and a score of 24 answers. A script found no text or button cut off, outside the page or over another, except lists that scroll. Not checked in Safari.
- 2026-12-28 (UTC), AC-9, the public site at `7749dc7` (the merge commit of #83), on an iPhone and an Android phone: pass. Sam was given the steps: play a round by tilt, add the game to the Home Screen and play from the icon, then text the link and look for the picture and the name Chin Up. Sam answered that list with "All tests worked", so the link picture rests on that one sentence. The steps were not reported one by one. Earlier the same evening Sam was asked to add the icon again from the test site and said "yes it worked for both".
- 2026-12-28 (UTC), AC-4: pass. Asked to have someone read the words from about 10 feet away, Sam said "Yes can read from 10 feet". Sam did not say which phone or which words.
