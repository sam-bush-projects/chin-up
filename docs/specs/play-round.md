---
status: implemented # draft | approved | implemented | superseded
phase: product
packages: [web]
evidence-date: 2026-12-26
---

# play-round: play one full round, from countdown to score

## Problem

The tilt test proves the controls, but there is no game yet. A group needs to play a whole round on one phone: get ready, guess words against the clock, and see how they did.

## Scope

**In:**

- Round rules in one domain module: word order, clock, answers, pass limit, result.
- Screens: ready, countdown, word, score.
- Tilt and buttons as the controls, reusing `tilt-test`'s module.
- `tilt-test`'s sideways page, for the screens used while the phone is held sideways.
- Timer and pass settings.
- `tilt-test`'s full screen helper, so the address bar is hidden during a round where the browser allows it.
- One built-in sample deck, so the round can be played before decks exist.

**Out:** (each item says where it goes instead)

- Writing, saving and picking decks, and the starter decks → `my-decks`.
- Final colours, type and sounds → a later look spec.
- Team names and running scores → after launch.

## Behaviour

- Start asks for tilt permission, then a 3-second countdown runs, then the first word shows and the clock starts.
- Tilts and taps before the first word do nothing. After the countdown, tilt counts only once the phone has been upright, as in `tilt-test`.
- **Page direction:** the countdown, word and score screens are always sideways, even with rotation lock on. The ready screen and its settings follow the phone like any other page.
- Words come in random order and never repeat in a round. The round ends when time runs out or the deck does.
- Correct or pass flashes green or red for 0.6 seconds, then the next word shows. The clock keeps running, and answers during the flash are ignored.
- **Settings:** timer 30, 60, 90 or 120 seconds (default 60); passes unlimited, 3 or none (default unlimited). They are remembered on the phone. With no passes left, a pass does nothing and the screen says `No passes left`.
- If the page is hidden (a call, a locked screen), the clock stops. Coming back shows Resume, which runs the countdown again on the same word.
- The phone is asked to keep its screen on during a round. If it can't, the round still works.
- **Full screen:** the tap on Start also asks for full screen, after the tilt permission, as in `tilt-test`. If the browser has no full screen for pages (iPhone) or refuses it, the round plays as before and shows no error. The taps on Resume and Play again ask again, because a call or a swipe can take the phone out of full screen. The page never goes back by itself.
- **Chrome's full-screen notice:** on Android, Chrome covers part of the page with `Drag from top…` each time a page enters full screen, for more than 6 seconds on Sam's phone. A page can't turn it off, and it covers the first words. The countdown stays 3 seconds all the same.
- **Home Screen app:** opened from its Home Screen icon the page has no address bar, so it never asks for full screen, and the notice never shows.
- The score screen shows the number correct and every word seen, marked correct or passed. A word still showing when time ran out is listed as `Time ran out`. Play again starts a new round with the same settings.

## Acceptance criteria

- **AC-1:** Given a 5-word deck and a fixed shuffle, when every word is answered, then each word shows exactly once and the round ends before the clock does. — `packages/web/test/round.test.ts`
- **AC-2:** Given a 60-second round, when 60 seconds pass after the countdown, then the round ends, later answers change nothing, and the word showing is marked `Time ran out`. — `packages/web/test/round.test.ts`
- **AC-3:** Given a word is showing, when a second answer comes within 0.6 seconds of the first, then only the first counts. — `packages/web/test/round.test.ts`
- **AC-4:** Given the page, when Start is tapped, the countdown ends, and Correct, Correct and Pass are tapped before time runs out, then the score screen shows 2 correct and lists each word with its mark. — `packages/web/test/round-page.test.ts`
- **AC-5:** Given a round with tilt on, when the phone tilts down and then up, returning to upright between, then the round records one correct and one pass; given the same tilts during the countdown, then nothing is recorded. — `packages/web/test/round-tilt.test.ts`
- **AC-6:** Given 40 seconds left, when the page is hidden for 30 seconds and Resume is tapped, then the same word shows after the countdown with 40 seconds left. — `packages/web/test/round.test.ts`
- **AC-7:** Given a phone that refuses to keep its screen on, when a round starts, then it plays normally and shows no error. — `packages/web/test/round-tilt.test.ts`
- **AC-8:** Given passes set to 3, when a fourth pass is made, then the word stays and `No passes left` shows; given passes set to none, then the first pass does the same. — `packages/web/test/round.test.ts`
- **AC-9:** Given the timer is set to 90 and passes to 3, when the page is reopened, then both are still set; given the saved settings are missing, unreadable or out of range, then 60 and unlimited are used. — `packages/web/test/settings.test.ts`
- **AC-10 (live procedure):** Given the test address, when Sam plays one full round by tilt and one by buttons on an iPhone and an Android phone, then each score matches what was played. — results recorded below.
- **AC-11:** Given an upright window, when the countdown, word and score screens show, then the page is turned sideways; when the ready screen shows, then it is not turned. — `packages/web/test/round-page.test.ts`
- **AC-12:** Given a browser with full screen, when Start is tapped, then full screen is asked for once, during the tap and after the tilt permission; when Resume or Play again is tapped, then it is asked for once more during that tap; given a browser that refuses it or has none, then the round plays normally and shows no error. — `packages/web/test/round-tilt.test.ts`
- **AC-13:** Given any browser, whether full screen is granted, refused, already on or missing, when Start, Resume or Play again is tapped, then the countdown runs from 3 and the word shows after 3 seconds. — `packages/web/test/round-notice.test.ts`
- **AC-14:** Given the game opened from its Home Screen icon, when Start, Resume or Play again is tapped, then full screen is never asked for and each countdown is 3 seconds. — `packages/web/test/round-notice.test.ts`
- **AC-15 (live procedure):** Given the test address on Sam's Android phone, when a round starts in Chrome or from the Home Screen icon, then the countdown runs from 3; from the icon, no notice shows. — results recorded below.

## Slices

| #   | ACs                            | What ships                                                                               | Est. core lines |
| --- | ------------------------------ | ---------------------------------------------------------------------------------------- | --------------- |
| 1   | AC-1, AC-2, AC-3, AC-4         | Walking skeleton: a full round played with the buttons, from countdown to score.         | 380             |
| 2   | AC-5, AC-6, AC-7, AC-10, AC-11 | The round played by tilt on a real phone, surviving interruptions and a sleeping screen. | 240             |
| 3   | AC-8, AC-9                     | Timer and pass settings.                                                                 | 180             |
| 4   | AC-12                          | The browser's address bar is hidden during a round, where the browser allows it.         | 80              |
| 5   | AC-14, AC-15                   | The Home Screen app never shows Chrome's full-screen notice.                             | 90              |
| 6   | AC-13                          | Every countdown is 3 seconds again.                                                      | 60              |

## Open questions

Each has a default answer that applies if nobody answers.

- **Which screens are always sideways?** → default: A.

  | Option                                                                    | Basis    | Evidence                                                                                                                        | Source |
  | ------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------- | ------ |
  | **A. Countdown, word and score; the rest follow the phone (recommended)** | judgment | Those three are used with the phone held sideways. Sam asked for a horizontal game screen. Menus and typing are easier upright. |        |
  | B. Every screen                                                           | judgment | One rule, but with rotation lock on the keyboard would open across a turned page.                                               |        |

- **What happens to the word showing when time runs out?** → default: A.

  | Option                                                     | Basis    | Evidence                                           | Source |
  | ---------------------------------------------------------- | -------- | -------------------------------------------------- | ------ |
  | **A. Listed as `Time ran out`, not counted (recommended)** | judgment | Nobody answered it, so neither mark would be true. |        |
  | B. Counted as a pass                                       | judgment | Simpler list, but it shows a pass nobody made.     |        |

- **Does an interruption stop the clock?** → default: A.

  | Option                                         | Basis    | Evidence                                                                                                                 | Source                                                                           |
  | ---------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
  | **A. Yes, with a Resume button (recommended)** | practice | The browser tells the page when it is hidden, and the guide says to stop work the player doesn't want in the background. | https://developer.mozilla.org/en-US/docs/Web/API/Document/visibilitychange_event |
  | B. No, the clock keeps running                 | judgment | Less to build, but a phone call loses the round.                                                                         |                                                                                  |

- **How long is the countdown when the page enters full screen?** → default: A.

  | Option                                        | Basis    | Evidence                                                                                                    | Source |
  | --------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------- | ------ |
  | **A. 3 seconds, as everywhere (recommended)** | judgment | Sam's choice. The notice lasts over 6 seconds on Sam's phone, so it still covers the first words in Chrome. |        |
  | B. 6 seconds                                  | judgment | Built in slice 5 to outlast the notice, then taken out: it was too short to outlast the notice.             |        |

## Decisions

Product-owner decisions, dated.

- 2026-12-25: timer choices 30, 60, 90 and 120 seconds, default 60. Passes unlimited, 3 or none, default unlimited.
- 2026-12-27: spec approved by Sam, with the default for each open question above. Claude opens the slice pull requests without asking each time; Sam decides every merge.
- 2026-12-27: Sam said "queue all when ready", so Claude now queues the game's pull requests once their checks pass. This replaces deciding each merge.
- 2026-12-27: after trying the tilt page on Android, Sam approved going full screen on Start, on the test page and in rounds (slice 4, AC-12). Sam then chose to ask again on Resume and Play again.
- 2026-12-27: Sam's screenshot from Android showed Chrome's notice over the first word. Asked how to handle it, Sam chose "Wait it out, and skip it in the app" (slice 5, AC-13 to AC-15).
- 2026-12-27: with the 6-second countdown published, Sam's phone still counted from 3, and Sam said "Countdown starts from 3 but I want to keep it that way". So every countdown is 3 seconds (slice 6, which changes AC-13 and AC-15). The Home Screen app still skips full screen.
- 2026-12-27: Sam said the notice lasts more than 6 seconds. Asked whether to stop going full screen in Chrome instead, Sam chose "Keep full screen and the pop-up".

## Dependencies

- `tilt-test`, slices 1 and 2, with its live results, and slice 3 for full screen.

## Live procedure results

- 2026-12-27, AC-10, iPhone and Android phone: pass. Sam said "Works well". Asked about a round by tilt and one with the buttons on each phone, with matching scores, Sam said "Both", then "Both rounds and phones". No scores were given in numbers.
- 2026-12-28 (UTC), AC-15, Chrome on Sam's Android phone, the public site at `6b0d5fc` (with slice 6): pass. Asked to start a round and say whether it counts from 3, Sam said "From 3".
- 2026-12-28 (UTC), AC-15, the Home Screen icon on the same phone, the public site at `7749dc7`: pass. Sam was asked to check that Chrome's pop-up doesn't show when the game opens from the icon, and answered the whole list of phone steps with "All tests worked". Slice 6 came later and didn't change how the icon's app skips full screen. The countdown from the icon was not reported on its own; AC-14's tests cover it.
- Both AC-15 checks used the public site, not the test address. It is the same game, published by hand.
