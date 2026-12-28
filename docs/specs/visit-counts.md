---
status: implemented # draft | approved | implemented | superseded
phase: product
packages: [web]
evidence-date: 2026-12-27
---

# visit-counts: count visits without tracking people, and say so

## Problem

After launch, Sam can't tell whether anyone uses Chin Up. Players can't tell what the site collects, or that their decks stay on their phone.

## Scope

**In:**

- Cloudflare Web Analytics on the public site's deck list.
- A short privacy note, linked from the deck list.

**Out:** (each item says where it goes instead)

- Counting rounds, decks made or links shared → a later spec, if visit counts leave a question open.
- Counting on the test site → not planned: it would mix Sam's testing into the numbers.
- A cookie banner → not planned: Cloudflare says its counter stores nothing in the browser and reads nothing stored there. This is not legal advice.

## Behaviour

- **What is counted:** when the public site opens on the deck list (`/` or `/?decks`), the page loads Cloudflare's counter. It loads after the deck list shows, so a slow or blocked counter never delays the game. With no connection, nothing is counted and nothing fails.
- **What never loads it:** a page opened with a shared deck, a round, the tilt test, the privacy note, the test site and a local build. A shared deck's words are in the part of its link after the `#`, and Cloudflare's docs don't say whether the counter reads that part. So the counter is never on a page that opened with one, and it is told not to follow address changes afterwards.
- **Referrer:** the page asks the browser to pass on only the site's name, not the full address, when moving between pages. A saved deck's code is then not sent along either.
- **Undercount:** someone who only opens a shared link, blocks counters or plays offline is not counted. The numbers show a trend, not an exact total.
- **Seeing the numbers:** Sam opens Web Analytics in the Cloudflare dashboard. It keeps six months.
- **The note:** a `Privacy` link at the bottom of the deck list opens `/?privacy`, in the game's style, with a link back. It works offline once `offline` ships. It reads:

  > **Privacy**
  >
  > Chin Up has no accounts, ads or cookies.
  >
  > **Your decks** stay on your phone. We never see them. A link you share holds the whole deck, so anyone who has the link can read it, and so can the app you send it with.
  >
  > **Tilt** is read on your phone during a round. It is never sent anywhere.
  >
  > **Visits** to the deck list are counted with Cloudflare Web Analytics. It tells us the country, the type of device, the browser and system, the site you came from, how the page was opened (such as a link, a reload, the back button or a saved copy), how fast it loaded and answered your taps, which part of it was largest, moved or was tapped, and how much memory it used. It uses no cookies, and Cloudflare says it doesn't store your IP address with the counts.
  >
  > **Hosting** is by Cloudflare, which handles every request to the site, as any web host does.

## Acceptance criteria

- **AC-1:** Given the deck list, when it opens, then a `Privacy` link is at the bottom; when it is followed, then `/?privacy` shows the note above, word for word, and a link back to the deck list. — `packages/web/test/visit-counts.test.ts`
- **AC-2:** Given a public build, when `/` or `/?decks` opens, then the counter is added once, after the deck list shows, with the site's token and with following address changes turned off; given it fails to load, then the deck list still works. — `packages/web/test/visit-counts.test.ts`
- **AC-3:** Given a public build, when a shared deck link, a round, `/?tilt` or `/?privacy` opens, then the counter is not added, also after the shared deck is saved and the deck list shows. — `packages/web/test/visit-counts.test.ts`
- **AC-4:** Given a test build, when its files are read, then they hold neither the counter's address nor its token; given either build, then the page's HTML limits the referrer to the site's name. — `packages/web/test/visit-counts.test.ts`
- **AC-5 (live procedure):** Given a public build in `vite preview` with the real counter, when Claude opens the deck list, plays a saved deck, returns to the list, then opens a shared link and saves it, and records everything sent to Cloudflare, then no deck name, deck word or deck code is in it, and nothing is sent from the shared deck's page. If something is, the counter does not ship. — results recorded below, before the pull request.
- **AC-6 (live procedure):** Given the public site is published, when Sam opens it on a phone and looks at Web Analytics after 10 minutes, then the visit is there, and the note lists every kind of data the dashboard shows. — results recorded below.

## Slices

| #   | ACs                          | What ships                                                                                                   | Est. core lines |
| --- | ---------------------------- | ------------------------------------------------------------------------------------------------------------ | --------------- |
| 1   | AC-1, AC-2, AC-3, AC-4, AC-5 | Walking skeleton: the counter on the public deck list, with the note that describes it.                      | 200             |
| 2   | AC-6                         | The counter and the note checked on the live public site, with the note completed from what the check finds. | 20              |

The counter and the note ship together, so the site never counts without saying so.

## Open questions

Each has a default answer that applies if nobody answers.

- **Which pages are counted?** → default: A.

  | Option                                  | Basis              | Evidence                                                                                                                                                         | Source                                                                   |
  | --------------------------------------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
  | **A. Only the deck list (recommended)** | practice, judgment | Cloudflare groups visits by path, and every page of the game has the same path, `/`. Counting rounds too would raise the total without saying which were rounds. | https://developers.cloudflare.com/web-analytics/data-metrics/dimensions/ |
  | B. Every page except shared decks       | judgment           | A bigger number, but one evening of play looks like many visits, and a saved deck's code could be sent.                                                          |                                                                          |

- **Are visitors in Europe counted?** → default: A.

  | Option                                               | Basis    | Evidence                                                                                                                 | Source                                                          |
  | ---------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------- |
  | **A. Yes (recommended)**                             | practice | Cloudflare says the counter reads and stores nothing in the browser and drops the IP address at its nearest data center. | https://developers.cloudflare.com/speed/observatory/rum-beacon/ |
  | B. No, use Cloudflare's setting that leaves them out | practice | The most careful choice, but the setting belongs to the automatic setup, which `no-transform` turns off on this site.    | https://developers.cloudflare.com/web-analytics/get-started/    |

## Decisions

Product-owner decisions, dated.

- 2026-12-25: anonymous visit counts with Cloudflare Web Analytics are in the first version (game plan).
- 2026-12-27: spec approved by Sam, with the wording of the privacy note (chose "Approve it") and the default for each open question above.
- 2026-12-28: Sam had the note's **Visits** part widened ("Yes widen privacy note"), because AC-5 showed that the counter also sends the slowest tap, which part of the page was largest or moved, and memory use.
- 2026-12-28: AC-6 showed that Web Analytics also lists how the page was opened and which part was tapped, so the **Visits** part names them too. Sam approved the wording ("Yes"), and that it leaves out Cloudflare's own guess at whether a visitor is a bot, which only filters bots out of the numbers.

## Dependencies

- `public-site`: the public build, and its slice 3 for AC-6. Cloudflare can't add the counter itself, because the site sends `no-transform`: <https://developers.cloudflare.com/web-analytics/faq/>.
- Turning off following address changes (`"spa": false`): <https://developers.cloudflare.com/web-analytics/get-started/web-analytics-spa/>.
- `look`: the note uses its style. `offline`: both change `vite.config.ts` and `main.ts`, so build one after the other.
- Human step, before slice 1 merges: in the Cloudflare dashboard, open Web Analytics, choose Add a site, enter `chinup.samuelbush.me`, choose the manual setup (JS snippet), and send Claude the snippet. Its token is not a secret: every visitor's browser receives it.
- AC-5 needs the building session to reach `static.cloudflareinsights.com`, which its network settings block today. The session asks Sam to allow it.

## Live procedure results

### AC-5: passed, 2026-12-28

Run by Claude with a throwaway Playwright script (Chromium 159, 390 x 844), twice: with the service worker and without it.

- **Setup:** the public build, and the real counter (`beacon.min.js` 2026.10.1, downloaded from Cloudflare that day), served by a local server under their real addresses instead of `vite preview`. The reports went to that server too, so it kept each one whole, and none of them is in Sam's numbers.
- **Path:** the deck list, a new deck with made-up words saved, its round played, back to the list, its shared link opened and saved, the list again. Then the shared link pasted into the tab that showed the counted list.
- **Result:** every counted list sent a report. Addresses, headers and contents were searched for the deck's name, each word, its id and its packed code: none was in any of them. As a control, the same search did find the id in the requests to the game's own server.
- **Shared deck's page:** nothing was sent from it, or from the list after Save. The two reports that arrived as one opened carry the page id of the counted list being left.
- **What a report holds:** the address without its query or `#…` part, the site you came from, load times and the slowest tap, which part of the page was largest or moved (`#app>h1`, `#decks>li`, never its text), the browser, memory use, and a random id for that page view.

### AC-6: passed, 2026-12-28

Sam opened the public site on a phone and sent a screenshot of Web Analytics, taken at 03:26 UTC (20:26 in Denver on 2026-12-27). Claude read the same numbers, grouped by kind of data, from Cloudflare's API.

- **Visit: passed.** The last 24 hours, for `chinup.samuelbush.me` without bots, show 11 visits and 13 page views. The first came after the publish at 02:52 UTC. 10 of the 13 page views are from phones, and every one has the path `/`.
- **Note: passed on the second publish.** At first the note was incomplete: Web Analytics also shows the navigation type (12 `navigate`, 1 `reload`) and the part of the page that was tapped (`#words`). The note named neither. It now names both.
- **Published note:** Sam published again after PR 88 (`publish` run 52239183236, finished 06:25:36 UTC). After it finished, Claude opened `/?privacy` on the public site in a browser: its five paragraphs match the note above word for word. The table below shows that they cover what Web Analytics holds, except the bot guess (Decisions, 2026-12-28).

What Web Analytics holds, from its API on 2026-12-28 and [Cloudflare's list](https://developers.cloudflare.com/web-analytics/data-metrics/dimensions/), and where the note says it:

| Web Analytics                                                 | The note                                                   |
| ------------------------------------------------------------- | ---------------------------------------------------------- |
| Visits, page views, their time, host and path (always `/`)    | "Visits to the deck list are counted"                      |
| Country                                                       | "the country"                                              |
| Device type                                                   | "the type of device"                                       |
| Browser, its engine and version; operating system and version | "the browser and system"                                   |
| Referrer                                                      | "the site you came from"                                   |
| Navigation type, and whether the page came from a cache       | "how the page was opened"                                  |
| Page load time, largest paint, response to a tap              | "how fast it loaded and answered your taps"                |
| The element that was largest or moved                         | "which part of it was largest, moved"                      |
| The element that was tapped                                   | "or was tapped"                                            |
| Bot or not, a filter                                          | not named: it is Cloudflare's own guess, to leave bots out |

Memory use is in the note because the counter sends it (AC-5). The API shows no field for it.
