---
status: implemented # draft | approved | implemented | superseded
phase: product
packages: [web]
evidence-date: 2026-12-27
---

# iphone-tip: tell iPhone players how to hide the address bar

## Problem

A round goes full screen on Android, but not on an iPhone: Safari only lets videos do that. An iPhone player can still lose the address bar by adding Chin Up to the Home Screen, but nothing tells them so. The way there differs per browser: a link opened in Messenger can't be added at all, and Chrome's Share button is not in its ••• menu.

## Scope

**In:**

- A short tip on the round's ready screen, for iPhone players only, with the steps for the browser they are in.
- A second line for players who have saved decks, because those decks do not move to the Home Screen app.
- The page settings that make the Home Screen icon open as an app on iPhones before iOS 26, with the name Chin Up.

**Out:** (each item says where it goes instead)

- A Home Screen icon picture → the look spec.
- Moving saved decks into the Home Screen app → a later spec, if players ask.
- Install prompts on Android → not needed, full screen works there.

## Behaviour

- The tip's first line depends on where the page is open:
  - Safari, and any browser not named here: `iPhone tip: to hide the address bar, tap Share (it may be under •••), then scroll down to Add to Home Screen.`
  - Chrome: `iPhone tip: to hide the address bar, tap Share in the address bar (not •••), then scroll down to Add to Home Screen.`
  - Inside another app, such as Messenger or Instagram: `iPhone tip: this page is open inside another app. To hide the address bar, tap •••, then Open in external browser.` The browser that opens then shows its own steps.
- The word Share has the iPhone's share icon in front of it: a square with an arrow pointing up.
- It shows on the ready screen, under the buttons, when the phone is an iPhone and the page is not already open from the Home Screen.
- If the player has saved decks, a second line reads: `Decks you saved here won't move with it.`
- On a phone held sideways the ready screen has no spare room, so the tip is hidden there.
- No other phone or computer shows it. If the saved decks can't be read, only the first line shows.

## Acceptance criteria

- **AC-1:** Given an iPhone in the browser, when the ready screen shows, then it has the first line; given an Android phone, or an iPhone with the page opened from the Home Screen, then it has no tip. — `packages/web/test/iphone-tip.test.ts`
- **AC-2:** Given an iPhone with a saved deck, when the ready screen shows, then the tip has both lines; given no saved decks, or decks that can't be read, then it has only the first. — `packages/web/test/iphone-tip.test.ts`
- **AC-3:** Given the page's HTML, when it is read, then it asks to open as an app from the Home Screen, named `Chin Up`. — `packages/web/test/iphone-tip.test.ts`
- **AC-4 (live procedure):** Given an iPhone at `https://chinup-test.samuelbush.me/?round`, when Sam follows the tip and opens the new icon, then the game opens with no address bar and no tip, and a round plays by tilt. — results recorded below.
- **AC-5:** Given an iPhone, when the ready screen shows in Safari, in Chrome or inside another app, then the first line is the one for that place. — `packages/web/test/iphone-tip.test.ts`
- **AC-6 (live procedure):** Given the same address opened from a Messenger chat on an iPhone, when Sam follows the tip there, and then the tip in the browser that opens, then the game is on the Home Screen. — results recorded below.

## Slices

| #   | ACs                    | What ships                                                   | Est. core lines |
| --- | ---------------------- | ------------------------------------------------------------ | --------------- |
| 1   | AC-1, AC-2, AC-3, AC-4 | Walking skeleton: the tip on the ready screen, on an iPhone. | 120             |
| 2   | AC-5, AC-6             | The steps fit Safari, Chrome and browsers inside other apps. | 80              |

## Open questions

None open.

## Decisions

Product-owner decisions, dated.

- 2026-12-27: Sam asked for the tip on the start screen: "Yeah add a short tip".
- 2026-12-27: Claude chose the exact wording and the line about saved decks. Sam saw pictures of the finished tip and approved it (chose "Approve and queue it").
- 2026-12-27: Sam then asked for the tip to say it is for iPhones, so it does not confuse Android users. It now starts with `iPhone tip:`. Android phones never show it.
- 2026-12-27: Sam tried slice 1 in Messenger and in Chrome and got stuck: "How to get to page on home screen? Tip doesn't really help much." So the steps now depend on the browser (slice 2, AC-5, AC-6). Sam saw pictures of the three tips and approved them (chose "Approve and queue it").

## Dependencies

- `play-round`: the ready screen. `my-decks`: the saved decks.
- Only videos go full screen in iPhone Safari: <https://bugs.webkit.org/show_bug.cgi?id=310661>.
- From iOS 26 every Home Screen site opens as an app; before that it needs a page setting: <https://webkit.org/blog/17333/webkit-features-in-safari-26-0/>.
- In iOS 26 Safari's default compact layout, Share is behind the ••• button: <https://community.glideapps.com/t/ios-26-add-to-home-screen-workflow-change/84599> (a user's report, to confirm in AC-4).
- In iOS 26 Safari the steps are •••, Share, then scroll down to Add to Home Screen: <https://www.macrumors.com/how-to/save-safari-bookmark-web-app-iphone-home-screen/>.
- In Chrome on iPhone, Share is in the address bar: <https://www.ghacks.net/2023/07/17/google-chrome-for-ios-now-lets-you-add-web-apps-to-your-home-screen/>. Its ••• menu ends in Share Chrome, which shares the app (Sam's screenshot, 2026-12-27).
- In Messenger on iPhone the menu item is Open in external browser, and a link can't open Safari from there (another project's phone check, October 2026): <https://github.com/lirrnaiad/pillar-portal/pull/17>. Other apps may name it a little differently.
- A browser inside another app has no `Safari/` in its user agent: <https://www.flyn.to/in-app-browser-detector>.
- A Home Screen app does not share storage with Safari: <https://bugs.webkit.org/show_bug.cgi?id=181849>.

## Live procedure results

- 2026-12-27, iPhone, slice 1, AC-4 not passed: Sam opened the page in Messenger and in Chrome, and could not find Add to Home Screen from the tip in either.
- 2026-12-27, iPhone, Chrome, with the steps for Chrome given in chat (the ones slice 2 shows): Sam added the page to the Home Screen ("Yeah works"). Asked whether the address bar was gone and tilting worked in a round from the icon, Sam said "Yes". Sam was not asked whether the tip was gone there, so AC-4 stays pending on that and on following the tip itself.
- 2026-12-27, iPhone, slice 2: asked to open the link from the Messenger chat, follow the tips, and say whether they ended up with the icon and whether the tip was gone when the game opened from it, Sam said "Works well".
- **AC-4: passed**, on Sam's word: no address bar and tilt works (the "Yes" above), and no tip.
- **AC-6: passed**, on Sam's word. Sam did not name the browser that opened or the iOS version.
