---
status: approved # draft | approved | implemented | superseded
phase: product
packages: [web]
evidence-date: 2026-12-27
---

# iphone-tip: tell iPhone players how to hide the address bar

## Problem

A round goes full screen on Android, but not on an iPhone: Safari only lets videos do that. An iPhone player can still lose the address bar by adding Chin Up to the Home Screen, but nothing tells them so.

## Scope

**In:**

- A short tip on the round's ready screen, for iPhone players only.
- A second line for players who have saved decks, because those decks do not move to the Home Screen app.
- The page settings that make the Home Screen icon open as an app on iPhones before iOS 26, with the name Chin Up.

**Out:** (each item says where it goes instead)

- A Home Screen icon picture → the look spec.
- Moving saved decks into the Home Screen app → a later spec, if players ask.
- Install prompts on Android → not needed, full screen works there.

## Behaviour

- The tip reads: `iPhone tip: to hide the address bar, tap Share (it may be under •••), then Add to Home Screen.`
- It shows on the ready screen, under the buttons, when the phone is an iPhone and the page is not already open from the Home Screen.
- If the player has saved decks, a second line reads: `Decks you saved here won't move with it.`
- On a phone held sideways the ready screen has no spare room, so the tip is hidden there.
- No other phone or computer shows it. If the saved decks can't be read, only the first line shows.

## Acceptance criteria

- **AC-1:** Given an iPhone in the browser, when the ready screen shows, then it has the first line; given an Android phone, or an iPhone with the page opened from the Home Screen, then it has no tip. — `packages/web/test/iphone-tip.test.ts`
- **AC-2:** Given an iPhone with a saved deck, when the ready screen shows, then the tip has both lines; given no saved decks, or decks that can't be read, then it has only the first. — `packages/web/test/iphone-tip.test.ts`
- **AC-3:** Given the page's HTML, when it is read, then it asks to open as an app from the Home Screen, named `Chin Up`. — `packages/web/test/iphone-tip.test.ts`
- **AC-4 (live procedure):** Given an iPhone at `https://chinup-test.samuelbush.me/?round`, when Sam follows the tip and opens the new icon, then the game opens with no address bar and no tip, and a round plays by tilt. — results recorded below.

## Slices

| #   | ACs                    | What ships                                                   | Est. core lines |
| --- | ---------------------- | ------------------------------------------------------------ | --------------- |
| 1   | AC-1, AC-2, AC-3, AC-4 | Walking skeleton: the tip on the ready screen, on an iPhone. | 120             |

## Open questions

None open.

## Decisions

Product-owner decisions, dated.

- 2026-12-27: Sam asked for the tip on the start screen: "Yeah add a short tip".
- 2026-12-27: Claude chose the exact wording and the line about saved decks. Sam saw pictures of the finished tip and approved it (chose "Approve and queue it").
- 2026-12-27: Sam then asked for the tip to say it is for iPhones, so it does not confuse Android users. It now starts with `iPhone tip:`. Android phones never show it.

## Dependencies

- `play-round`: the ready screen. `my-decks`: the saved decks.
- Only videos go full screen in iPhone Safari: <https://bugs.webkit.org/show_bug.cgi?id=310661>.
- From iOS 26 every Home Screen site opens as an app; before that it needs a page setting: <https://webkit.org/blog/17333/webkit-features-in-safari-26-0/>.
- In iOS 26 Safari's default compact layout, Share is behind the ••• button: <https://community.glideapps.com/t/ios-26-add-to-home-screen-workflow-change/84599> (a user's report, to confirm in AC-4).
- A Home Screen app does not share storage with Safari: <https://bugs.webkit.org/show_bug.cgi?id=181849>.

## Live procedure results

Not run yet.
