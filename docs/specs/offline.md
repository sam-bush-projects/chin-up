---
status: implemented # draft | approved | implemented | superseded
phase: product
packages: [web]
evidence-date: 2026-12-27
---

# offline: play with no internet after one visit

## Problem

The game needs a connection every time a page opens, and Play opens a new page. In a car, a cabin or a plane, or on bad party Wi-Fi, a player who has used Chin Up before gets the browser's error page instead of a round.

## Scope

**In:**

- After one visit with a connection, every page of the game opens and works without one.
- A new version replaces the stored one by itself, and never leaves a player with a broken mix of the two.

**Out:** (each item says where it goes instead)

- Saved decks → already on the phone (`my-decks`).
- Counting plays made offline → not planned (`visit-counts`).
- An "update available" message or button → a later spec, if stored versions prove confusing.
- An install prompt on Android → not planned (`iphone-tip`).

## Behaviour

- On the first visit the page works as it does today. In the background, the browser then stores the game's own files: the page, script, styles, font, icons and manifest. The picture for texted links and the font's licence are left out.
- From then on, the stored files are used first, with or without a connection. The deck list, a round, the editor, a shared deck link and `/?tilt` all open offline.
- Each time a page opens with a connection, the browser looks for a new version. It downloads in the background and is used from the next page opened. A page already open keeps working with the files it started with.
- Every file is checked against the build's own fingerprint as it is stored. If a download is cut off, or the site is halfway through publishing, nothing changes and the browser tries again on a later page.
- Requests to other sites are never stored or changed.
- A browser that can't store files, or is out of space, plays online as today, with no message.
- The browser may clear the stored files after some weeks without a visit. One visit with a connection stores them again.
- On an iPhone the Home Screen app keeps its own files, apart from Safari's. It must be opened once with a connection too.

## Acceptance criteria

- **AC-1:** Given a build, when its list of files to store is read, then it names every file the page, styles and manifest use, with the fingerprint of the built file, and leaves out the link picture, the licence and `_headers`; given one built file changes, then the list changes. — `packages/web/test/offline.test.ts`
- **AC-2:** Given the files are stored and there is no connection, when `/`, `/?decks`, `/?round&deck=food`, `/?tilt` or the page of a shared link is requested, then the stored page is the answer, and each file it uses comes from the store. — `packages/web/test/offline.test.ts`
- **AC-3:** Given a file that fails to download or doesn't match its fingerprint, when a version is being stored, then that version is dropped and the earlier one still answers. — `packages/web/test/offline.test.ts`
- **AC-4:** Given a new version has been stored, when the next page opens, then it is the new version; and when a page of the version before asks for one of its own files, then it still gets it; and versions older than that are deleted. — `packages/web/test/offline.test.ts`
- **AC-5:** Given a request to another site, or one that isn't a plain read, when it is made, then the store leaves it alone; given a browser without this feature, or one that refuses it, when the page opens, then the deck list shows and nothing fails. — `packages/web/test/offline.test.ts`
- **AC-6 (live procedure):** Given `vite preview` and Playwright, when Claude opens `/` once, turns the network off and plays a round from the deck list, then every page opens, in the game's own font; and when a changed build replaces the first, then the second page opened with a connection shows the change. — results recorded below.
- **AC-7 (live procedure):** Given the test address opened once on an iPhone and an Android phone, when Sam turns on airplane mode, closes the browser, opens the address again and plays a round, then it works on both; and the same from the iPhone's Home Screen icon, after opening it once with a connection. — results recorded below.

## Slices

| #   | ACs                    | What ships                                                                     | Est. core lines |
| --- | ---------------------- | ------------------------------------------------------------------------------ | --------------- |
| 1   | AC-1, AC-2, AC-3, AC-5 | Walking skeleton: the game is stored on the first visit and plays offline.     | 280             |
| 2   | AC-4, AC-6, AC-7       | A new version takes over safely, checked in a browser and then on both phones. | 140             |

Slice 1 already replaces an old version on the next page. Slice 2 adds keeping the version before it. Don't publish the public site between the two.

## Open questions

Each has a default answer that applies if nobody answers.

- **Which comes first, the stored game or the newest one?** → default: A.

  | Option                                                                        | Basis              | Evidence                                                                                                                                                     | Source                                            |
  | ----------------------------------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- |
  | **A. The stored game; a new version shows from the next page (recommended)**  | practice, judgment | The browser looks for a new version on each page opened, and drops one that fails to store. Pages open at once on bad Wi-Fi, but a fix shows one page later. | https://web.dev/articles/service-worker-lifecycle |
  | B. The newest from the site; the stored game only when there is no connection | judgment           | A fix shows at once, but on weak Wi-Fi each page waits for the site before it gives up, and Play opens a page for every round.                               |                                                   |

- **Does the game say that it is ready to play offline?** → default: A.

  | Option                           | Basis    | Evidence                                                                        | Source |
  | -------------------------------- | -------- | ------------------------------------------------------------------------------- | ------ |
  | **A. No (recommended)**          | judgment | It just works, and the deck list stays short.                                   |        |
  | B. A small line on the deck list | judgment | Helps someone about to board a plane, but is one more line everyone else reads. |        |

## Decisions

Product-owner decisions, dated.

- 2026-12-25: offline play after the first visit is in the first version (game plan). If time runs short before January 1, it is the first thing to cut.
- 2026-12-27: spec approved by Sam (chose "Approve it"), with the default for each open question above.

## Dependencies

- `look` slice 3 adds the icons and manifest. Build this after it merges, so they are in the list.
- `public-site`: `vite.config.ts` makes the list, and `no-transform` keeps the served files identical to the build. Cloudflare answers `/index.html` with a redirect, so the page is stored as `/`: <https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/>.
- WebKit removes stored files left unused for a few weeks: <https://webkit.org/?p=8090>.
- A Home Screen app does not share storage with Safari: <https://bugs.webkit.org/show_bug.cgi?id=181849>.

## Live procedure results

- 2026-12-28, AC-6, `vite preview` with Playwright (Chromium), three builds with a different script each: pass. After one visit, with the server stopped and the network off, a round played from the deck list to its score, in Archivo; `/?decks`, `/?tilt`, `/?round&deck=food` and a damaged shared link opened too. When the second build replaced the first, the second page opened with a connection was the new one, and the page still open got its own script offline. After the third build, the first was deleted. With the stored files cleared and the worker kept, one visit stored them again. No page errors. Not checked in Safari.
- 2026-12-28 (UTC), AC-7, the test address on an iPhone and an Android phone, after slice 2 was published there (PR 81; PRs 82 and 83 followed the same evening, with the same worker code): pass. Sam was given the steps: open it with a connection, airplane mode, close the browser, open it again, play a round, then the same from the icon. Sam said "Works offline for both phones". Asked if that included the iPhone's Home Screen icon in airplane mode, Sam said "Yes". The steps were not reported one by one.
