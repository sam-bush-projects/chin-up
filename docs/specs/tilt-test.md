---
status: approved # draft | approved | implemented | superseded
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
- A word that stays the right way up for friends when the phone's rotation lock is on.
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
- **Word direction:** the word is always laid out for a phone held sideways. If the browser window is upright (rotation lock on), the page turns the word 90 degrees, towards whichever long edge is up. It keeps its last direction while the phone is tilted too far to tell.
- The test address is unlisted: no sign-in, a `noindex` header, and nothing links to it. The page sends no data anywhere.

## Acceptance criteria

- **AC-1:** Given (beta, gamma) of (90, 0), (0, 90), (0, −90), (0, 0) and (180, 0), when the facing angle is computed, then it is 0, 0, 0, +90 and −90, within 0.001. — `packages/web/test/tilt.test.ts`
- **AC-2:** Given a detector, when readings go upright, −50, −60, −30, −50, upright, +50, then it emits exactly `correct`, `pass`; and given it starts at +90 or gets a null angle, then it emits nothing until it has been upright. — `packages/web/test/tilt.test.ts`
- **AC-3:** Given a browser with `requestPermission`, when Start is tapped, then it is called once during the tap, and `granted` gives `Tilt on` while `denied` or an error gives `Tilt blocked, use the buttons`; given a browser without it, then no permission is asked; given no reading within 1 second, then the status is `No tilt sensor, use the buttons`. — `packages/web/test/permission.test.ts`
- **AC-4:** Given the page with tilt blocked, when Correct is tapped twice and Pass once, then the counts read 2 and 1 and the screen flashes green, green, red. — `packages/web/test/page.test.ts`
- **AC-5 (live procedure):** Given the build at `https://chinup-test.samuelbush.me`, when Sam opens it on an iPhone (Safari) and an Android phone (Chrome), taps Start, allows tilt, and tilts down five times and up five times with the phone held sideways at the forehead, then each phone shows Correct 5 and Pass 5. — results recorded below.
- **AC-6:** Given an upright window, when the phone's right edge points up, then the word is turned 90 degrees clockwise, and when its left edge points up, 90 degrees anticlockwise; given a sideways window, then it is not turned; given the phone goes past 45 degrees up or down, then the last direction is kept. — `packages/web/test/word-direction.test.ts`
- **AC-7 (live procedure):** Given the same address, when Sam repeats AC-5 with rotation lock on, then friends see the word the right way up, and the counts are again 5 and 5. — results recorded below.

## Slices

| #   | ACs                          | What ships                                                                                      | Est. core lines |
| --- | ---------------------------- | ----------------------------------------------------------------------------------------------- | --------------- |
| 1   | AC-1, AC-2, AC-3, AC-4, AC-5 | Walking skeleton: the web package, the tilt module and the test page, live at the test address. | 350             |
| 2   | AC-6, AC-7                   | The word stays the right way up with rotation lock on.                                          | 100             |

## Open questions

Each has a default answer that applies if nobody answers.

- How does the test page get online? → default: Claude publishes each test build to `chinup-test.samuelbush.me` through Sam's connected Cloudflare account. It creates one Worker, `chin-up-test`, and one DNS name, and changes nothing else. The other way is for Sam to connect the GitHub repository in the Cloudflare dashboard, which publishes automatically but needs setup first.
- Are 45 and 25 degrees right? → default: start there, and change them from what the phones show.

## Decisions

Product-owner decisions, dated.

- 2026-12-25: tilt down is correct, tilt up is pass, and on-screen buttons are always available.
- 2026-12-26: spec approved by Sam, with the defaults for both open questions. Claude publishes test builds to `chinup-test.samuelbush.me` and opens the two slice pull requests; approving the spec also approves the plan.

## Dependencies

None. Tilt permission needs a tap and a secure page: <https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent/requestPermission_static>.

## Live procedure results

Not run yet.
