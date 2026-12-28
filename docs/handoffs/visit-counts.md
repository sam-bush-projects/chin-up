---
spec: docs/specs/visit-counts.md
---

# visit-counts: handoff

## Plan

Reviewed 2026-12-28 by the main session.

### AC → test map

- AC-1 to AC-4: unit, `packages/web/test/visit-counts.test.ts`. AC-4 uses two real Vite builds (plain and `mode: "public"`) in temp directories, as `offline.test.ts` does.
- AC-5: live procedure before slice 1's PR. AC-6: live procedure after publishing.

### Design

- `src/visits.ts` exports `countVisit()`: it appends one `<script type="module">` to the global `document.head`, with `src` `https://static.cloudflareinsights.com/beacon.min.js` and `data-cf-beacon` `{"token":"986eb7ee16224a3f870da460027de24c","spa":false}`, set before the append.
- `src/app.ts` decides which page is counted. In the final `else` only, after `mountDecks`: `if (import.meta.env.MODE === "public") countVisit();`. Never call it from `decks-page.ts` or `share-page.ts`: a list shown after a shared deck must not be counted. Vite replaces `MODE`, so a test build drops the counter. Read it at call time, so `vi.stubEnv` works.
- `src/privacy-page.ts`: `mountPrivacy(root)` at `/?privacy`, `data-screen="privacy"`.
- `index.html`: `<meta name="referrer" content="strict-origin" />`. `strict-origin-when-cross-origin` would still send the full address inside the site.

### Slice 1

- Tests:
  - AC-1: the `Privacy` link is the last thing on the deck list. Follow its `href`: the note's paragraphs match the spec word for word, the bold lead-ins are `<strong>`, and a link goes back to `?decks`.
  - AC-2: at `/` and `/?decks`, one script, added after the deck list is in the page (a `MutationObserver`), with the token and `spa` false. After an `error` event on it, a deck can still be saved.
  - AC-3: none at `/?round`, `/?round&deck=food`, `/?round&deck=gone`, `/?tilt`, `/?privacy`, and a shared deck link, also after Save and after Don't save. Without mode `public`, none at `/`.
  - AC-4: no file of the plain build holds the counter's host or token; the public build holds both (the control). Both have the referrer tag.
  - Remove leftover scripts from `document.head` before each test.
- Source: `src/vite-env.d.ts` (`vite/client` types), `src/visits.ts`, `src/privacy-page.ts`, `src/app.ts`, `src/decks-page.ts` (the link), `src/decks.css`, `index.html`.
- Docs: `packages/web/AGENTS.md`, `docs/setup.md` (Cloudflare site added; AC-6 pending). Not the root `AGENTS.md`: it is 4 bytes under its cap.
- Before the PR: look at both screens in Playwright, then AC-5 with a throwaway script. AC-5 must also cover a shared link opened in a tab that shows the counted list: `app.ts` reloads on `hashchange`, and the counter may report as the page closes.

### Slice 2

AC-6 results in the spec. The check found two kinds of data the note left out, so this slice also changes the note and its AC-1 test. After the next publish: `implemented` in the spec, index and `docs/setup.md`, and delete this file.

### Answers to the plan's questions

- `/?round&deck=<unknown id>` shows the list but is not counted: the spec counts `/` and `/?decks` only.
- Core lines are about 300, over the spec's estimate of 200, because tests count. Under the target of 400.
- If AC-5 finds a deck code in anything sent, the counter does not ship: ask Sam.

## Slices

| #   | State     | Branch                         | PR  |
| --- | --------- | ------------------------------ | --- |
| 1   | merged    | `claude/project-thread-ax08o3` | 83  |
| 2   | in review | `claude/project-thread-43jyg2` |     |

## Next session

Start line: `Finish slice 2 of docs/specs/visit-counts.md`, in a new session from latest main, once Sam has published the public site with the completed note.

Then: check that `/?privacy` on the public site matches the spec, record it under AC-6, set `implemented` in the spec and index, mark the `docs/setup.md` row done, and delete this file.

Now: branch `claude/project-thread-43jyg2`, nothing uncommitted, last `pnpm check` passed, next action: Sam confirms the wording, then queue the PR when its checks are green.

Read: the spec and its row in `docs/setup.md`.

Lessons:

- The counter drops the query and the `#…` part of an address itself. In AC-6, compare what the dashboard shows with the note, and take a wording change to Sam.
- To record the counter's reports whole, map its hosts to a local HTTPS server (`--host-resolver-rules`): Playwright doesn't show the body of a `sendBeacon`.
