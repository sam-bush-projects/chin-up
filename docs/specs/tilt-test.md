---
status: implemented # draft | approved | implemented | superseded
phase: product
packages: [web]
---

# tilt-test: prove tilt works on a real iPhone and a real Android phone

## Problem

Chin Up is played by tilting a phone held to the forehead. Tilt is the riskiest part of the plan: iPhones need permission first, phones report angles differently in portrait and landscape, and a rotation lock can turn the word sideways. Sam needs to know it works on real phones before the rest of the game is built on it.

## Scope

**In:**

- The web app package, `packages/web`: TypeScript, built with Vite into static files.
- A tilt module the game will reuse: angle, correct or pass, permission.
- One test page: a sample word, Start, Correct and Pass buttons, counts and a live readout.
- A page that is always sideways, and the right way up for friends, even when the phone's rotation lock is on.
- A page that hides the browser's address bar during play, where the browser allows it.
- An unlisted test address, `chinup-test.samuelbush.me`.

**Out:** (each item says where it goes instead)

- Countdown, timer, real words, score → `play-round`.
- The public address `chinup.samuelbush.me` and automatic publishing → a launch spec.
- The bold look → a later look spec. This page is plain.

## Behaviour

- **Facing angle:** `asin(cos(beta) × cos(gamma))` in degrees, from the browser's `deviceorientation` event. 0 is upright, +90 is screen to the ceiling, −90 is screen to the floor. It is the same in portrait and in both landscape positions.
- **Correct** fires at −45 or lower (tilt down). **Pass** fires at +45 or higher (tilt up).
- After either, nothing fires again until the phone is back within 25 degrees of upright. The same rule applies at the start, so a phone lying on a table fires nothing. Readings with no angle are ignored.
- **Start** asks for tilt permission inside the tap, where the browser has `DeviceOrientationEvent.requestPermission` (iPhone). Elsewhere it starts listening at once.
- The status line reads `Tilt on`, `Tilt blocked, use the buttons` (refused or failed) or `No tilt sensor, use the buttons` (no reading within 1 second).
- The Correct and Pass buttons always work. A result flashes the screen green or red and adds one to its count.
- **Page direction:** the page is always laid out for a phone held sideways. If the browser window is upright (rotation lock on, or the phone held upright), the whole page turns 90 degrees and fills the window: word, buttons and status line. Its top goes towards whichever long edge is up. Before the first reading, and with no tilt, it turns 90 degrees clockwise. It keeps its last direction while the phone is tilted too far to tell, or while neither long edge is clearly up. If the window is sideways, the page does not turn.
- **Full screen:** the same tap on Start asks the browser to show the whole document full screen, with its own controls hidden. The tilt permission is asked first, because a full screen request uses up the tap. If the browser has no full screen for pages (iPhone) or refuses it, the page plays as before and shows no error. If the player leaves full screen, the page does not go back by itself.
- The test address is unlisted: no sign-in, a `noindex` header, and nothing links to it. The page sends no data anywhere.

## Acceptance criteria

- **AC-1:** Given (beta, gamma) of (90, 0), (0, 90), (0, −90), (0, 0) and (180, 0), when the facing angle is computed, then it is 0, 0, 0, +90 and −90, within 0.001. — `packages/web/test/tilt.test.ts`
- **AC-2:** Given a detector, when readings go upright, −50, −60, −30, −50, upright, +50, then it emits exactly `correct`, `pass`; and given it starts at +90 or gets a null angle, then it emits nothing until it has been upright. — `packages/web/test/tilt.test.ts`
- **AC-3:** Given a browser with `requestPermission`, when Start is tapped, then it is called once during the tap, and `granted` gives `Tilt on` while `denied` or an error gives `Tilt blocked, use the buttons`; given a browser without it, then no permission is asked; given no reading within 1 second, then the status is `No tilt sensor, use the buttons`. — `packages/web/test/permission.test.ts`
- **AC-4:** Given the page with tilt blocked, when Correct is tapped twice and Pass once, then the counts read 2 and 1 and the screen flashes green, green, red. — `packages/web/test/page.test.ts`
- **AC-5 (live procedure):** Given the build at `https://chinup-test.samuelbush.me`, when Sam opens it on an iPhone (Safari) and an Android phone (Chrome), taps Start, allows tilt, and tilts down five times and up five times with the phone held sideways at the forehead, then each phone shows Correct 5 and Pass 5. — results recorded below.
- **AC-6:** Given an upright window, when the page opens, then the whole page (word, buttons and status line) is turned 90 degrees clockwise; when the phone's right edge points up, then it is turned 90 degrees clockwise, and when its left edge points up, 90 degrees anticlockwise; given a sideways window, then it is not turned, also when the window changes while the page is open; given the phone goes past 45 degrees up or down, then the last direction is kept. — `packages/web/test/word-direction.test.ts`
- **AC-7 (live procedure):** Given the same address, when Sam repeats AC-5 with rotation lock on, then the whole page is sideways, friends see the word the right way up, and the counts are again 5 and 5. — results recorded below.
- **AC-8:** Given a browser with full screen, when Start is tapped, then full screen is asked for once, for the whole document with the browser's controls hidden, during the tap and after the tilt permission; given a browser that refuses it or has none, then tilt still starts, the status is still `Tilt on` and nothing throws. — `packages/web/test/full-screen.test.ts`

## Slices

| #   | ACs                          | What ships                                                                                      | Est. core lines |
| --- | ---------------------------- | ----------------------------------------------------------------------------------------------- | --------------- |
| 1   | AC-1, AC-2, AC-3, AC-4, AC-5 | Walking skeleton: the web package, the tilt module and the test page, live at the test address. | 350             |
| 2   | AC-6, AC-7                   | The whole page stays sideways and the right way up with rotation lock on.                       | 100             |
| 3   | AC-8                         | Start hides the browser's address bar, where the browser allows it.                             | 80              |

## Open questions

None open.

## Decisions

Product-owner decisions, dated.

- 2026-12-25: tilt down is correct, tilt up is pass, and on-screen buttons are always available.
- 2026-12-26: spec approved by Sam, with the defaults for both open questions, below. Claude opens the two slice pull requests; approving the spec also approves the plan.
  - Publishing: Claude publishes each test build to `chinup-test.samuelbush.me` through Sam's connected Cloudflare account. It creates one Worker, `chin-up-test`, and one DNS name, and changes nothing else.
  - Angles: start at 45 and 25 degrees, and change them from what the phones show.
- 2026-12-26: after the first Android try, Sam said "The ui is vertical instead of horizontal". So the whole page turns, not only the word. This changes the Page direction rule (was Word direction), AC-6 and AC-7.
- 2026-12-27: after trying Android, Sam said "Without rotation lock looks weird url is cutting off view", and approved going full screen on Start (slice 3, AC-8), on the test page and in rounds. Rounds call the same helper, through `play-round`.

## Dependencies

None. Tilt permission needs a tap and a secure page: <https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent/requestPermission_static>.

Full screen also needs a tap: <https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen>. On iPhone only videos can use it: <https://bugs.webkit.org/show_bug.cgi?id=310661>.

## Live procedure results

- 2026-12-26, Android phone, Chrome, first try, not a pass for AC-5: tilt fired both ways, but the window stayed upright. Sam: "The ui is vertical instead of horizontal". The counts were not a clean run of five and five.
- 2026-12-27, sideways page, phone not named: Sam: "sideways version looks good". No counts given, so AC-5 and AC-7 stay pending.
- 2026-12-27, Android phone, sideways page: Sam: "Works with and without rotation lock." No counts given, so AC-5 and AC-7 stay pending. With rotation lock off, the address bar took about a fifth of the height (slice 3).
- 2026-12-27, Android phone, after slice 3: Sam: "Works well android". The address bar goes away.
- 2026-12-27, iPhone: asked whether five tilts down and five up showed Correct 5 and Pass 5, Sam said "Tilting worked great". The page does not go full screen there, as expected.
- **AC-5: passed** on both phones, on Sam's word. Sam gave no counts in numbers.
- 2026-12-27, iPhone, rotation lock: asked whether rotation lock was on when they tried the iPhone, Sam said "Yes it worked".
- **AC-7: passed** on both phones, on Sam's word (Android: "Works with and without rotation lock."). Sam gave no counts in numbers.
- Left for later, now that both are recorded: move the tilt test off `/` (for example to `/?tilt`), and fix the browser tab, which still says "Chin Up tilt test" on the game's pages.
