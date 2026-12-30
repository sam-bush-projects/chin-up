---
status: implemented # draft | approved | implemented | superseded
phase: product
packages: [root, web]
evidence-date: 2026-12-27
---

# public-site: open the game at chinup.samuelbush.me and publish from GitHub

## Problem

The main address still opens the tilt test, the browser tab says "Chin Up tilt test", and the public address does not exist. Every update is uploaded by hand to a test address. Players need one address that opens the game, and Sam needs a way to publish without Claude uploading files.

## Scope

**In:**

- The deck list as the first page, and the name Chin Up in the browser tab.
- Publishing the test site after every merge to `main`.
- Publishing the public site when Sam runs a GitHub workflow by hand.

**Out:** (each item says where it goes instead)

- Colours, type, Home Screen icon and the picture shown with a link → a look spec.
- Playing offline → an offline spec.
- Visit counts and the privacy note → a visit-counts spec.
- The iPhone Home Screen tip → `iphone-tip`.
- Moving decks saved at the test address → not planned: browsers keep each address's storage apart. Share the deck by link and save it again at the public address.

## Behaviour

- `/` shows the deck list, the same page as `/?decks`. `/?round`, `/?decks` and shared links work as before. The tilt test moves to `/?tilt`.
- The tab and the page's title read `Chin Up` on every page.
- A merge to `main` builds the site and publishes it to `chinup-test.samuelbush.me`.
- The `publish` workflow, run by hand on `main`, builds the same commit and publishes it to `chinup.samuelbush.me`. Nothing else publishes there. Run on another branch, it stops before it publishes.
- The test site asks search engines to stay away; the public site does not. Both keep `no-transform`.
- If the build fails or the Cloudflare token is missing, the workflow run is red and the site stays as it was.

## Acceptance criteria

- **AC-1:** Given the address `/`, when the page opens, then the deck list shows, with the starter decks and New deck; given `/?decks`, then the same page shows. — `packages/web/test/public-site.test.ts`
- **AC-2:** Given the page's HTML, when it is read, then its title is `Chin Up`. — `packages/web/test/public-site.test.ts`
- **AC-3:** Given `/?tilt`, when the page opens, then the tilt test shows; given `/?round` or a shared deck link, then the round or the preview shows as before. — `packages/web/test/public-site.test.ts`
- **AC-4:** Given a test build and a public build, when their files are read, then only the test build has `noindex`, in its headers and its HTML, and both have `no-transform`. — `packages/web/test/publish-config.test.ts`
- **AC-5:** Given the workflow files and the Cloudflare settings file, when they are read, then a push to `main` publishes only the Worker for `chinup-test.samuelbush.me`, and the Worker for `chinup.samuelbush.me` is published only by a run started by hand on `main`. — `packages/web/test/publish-config.test.ts`
- **AC-6 (live procedure):** Given the Cloudflare token is set, when a pull request merges to `main`, then `curl -sI https://chinup-test.samuelbush.me` prints `HTTP/2 200` and `x-robots-tag: noindex`, and the page's script file is the one that commit builds. — results recorded below.
- **AC-7 (live procedure):** Given Sam opens Actions, `publish`, Run workflow on `main`, when the run is green, then `curl -sI https://chinup.samuelbush.me` prints `HTTP/2 200` and no `x-robots-tag`, and a round plays by tilt there on an iPhone and an Android phone. — results recorded below.
- **AC-8:** Given a build that fails, or a missing Cloudflare token or account id, when the `publish` workflow's steps run for either site, then the run fails and nothing is published, so the site stays as it was. — `packages/web/test/publish-config.test.ts`

## Slices

| #   | ACs                    | What ships                                                                                 | Est. core lines |
| --- | ---------------------- | ------------------------------------------------------------------------------------------ | --------------- |
| 1   | AC-1, AC-2, AC-3       | Walking skeleton: the main address opens the game, under its own name.                     | 60              |
| 2   | AC-4, AC-5, AC-6, AC-8 | Each merge publishes the test site.                                                        | 160             |
| 3   | AC-7                   | Sam publishes the public site with the button. Mostly a live step on what slice 2 defines. | 40              |

## Open questions

Each has a default answer that applies if nobody answers.

- **What publishes the public site?** → default: A.

  | Option                                                               | Basis    | Evidence                                                                                            | Source |
  | -------------------------------------------------------------------- | -------- | --------------------------------------------------------------------------------------------------- | ------ |
  | **A. Sam runs a workflow; merges reach the test site (recommended)** | judgment | A bad merge can't break a party in progress, and Sam can try each change on a phone first.          |        |
  | B. Every merge publishes both sites                                  | judgment | No button to press, but Claude queues its own pull requests, so changes would go out with no check. |        |

- **What does the publishing?** → default: A.

  | Option                                              | Basis    | Evidence                                                                                                         | Source                                                                        |
  | --------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
  | **A. GitHub Actions with Wrangler (recommended)**   | practice | Cloudflare documents it, and Actions already checks out this SHA-256 repository. Sam makes one Cloudflare token. | https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/ |
  | B. Cloudflare's own Git connection (Workers Builds) | practice | No token to store, but its docs, as searched, don't say whether it can read a SHA-256 repository.                | https://developers.cloudflare.com/workers/ci-cd/builds/                       |

- **What does the main address open?** → default: A.

  | Option                               | Basis    | Evidence                                                                             | Source |
  | ------------------------------------ | -------- | ------------------------------------------------------------------------------------ | ------ |
  | **A. The deck list (recommended)**   | judgment | Picking a deck is step 1 of the game plan, and the page already exists.              |        |
  | B. A welcome page with a Play button | judgment | Room to explain the game, but one more tap and one more page to build before launch. |        |

- **Does the tilt test stay?** → default: A.

  | Option                                | Basis    | Evidence                                                                | Source |
  | ------------------------------------- | -------- | ----------------------------------------------------------------------- | ------ |
  | **A. Yes, at `/?tilt` (recommended)** | judgment | It shows the angle, which helps when someone's phone doesn't tilt well. |        |
  | B. Remove it                          | judgment | Less code, but nothing left to diagnose a phone with.                   |        |

## Decisions

Product-owner decisions, dated.

- 2026-12-27: spec approved by Sam (chose "Approve it"), with the default for each open question above. The card named the deck list as the first page, merges updating the test site, and the public site changing only by the button.
- 2026-12-27: AC-8 added, approved by Sam (answered "yes" to adding a test that a failed build or missing token leaves the site unchanged). It tests the Behaviour line that was already there.
- 2026-12-28: Sam asked for the fix that lets only `main` use the Cloudflare secrets ("do the fix"). Both `publish` jobs use the GitHub environment `cloudflare`, and AC-5's test checks it. The environment itself is a human step in `docs/setup.md`.

## Dependencies

- `play-round`, `my-decks` and `share-deck`, all implemented.
- `iphone-tip` is being reworked and also touches `index.html`. Merge whichever is second on top of the first.
- Human steps, before slice 2 can publish: make a Cloudflare API token limited to this account and `samuelbush.me`, then store it with `gh secret set CLOUDFLARE_API_TOKEN -R sam-bush-projects/chin-up`, and the account id with `gh secret set CLOUDFLARE_ACCOUNT_ID -R sam-bush-projects/chin-up`. Slice 2 adds both to `docs/setup.md`. Since 2026-12-28 they move to the `cloudflare` environment: follow `docs/setup.md`.

## Live procedure results

- AC-6: passed 2026-12-27, on the merge commit of #76 (`5e2a26f`). `curl -sI https://chinup-test.samuelbush.me` printed `HTTP/2 200` and `x-robots-tag: noindex`. The live page, script (`index-Bo95-Jag.js`) and stylesheet had the same SHA-256 as a build of that commit. The first three runs (#74, #75 and the first try of #76) failed with `No access to the specified service`: the token's Workers Scripts permission was limited to `samuelbush.me`. The site stayed as it was. Sam widened it to the account, and a re-run of #76's job passed.
- AC-7: passed 2026-12-28 (UTC), on the merge commit of #83 (`7749dc7`). Sam ran `publish` by hand on `main` and the run was green (52212703537). `curl -sI https://chinup.samuelbush.me` printed `HTTP/2 200` and no `x-robots-tag`, and every file served had the same SHA-256 as a public build of that commit. For about the first 30 seconds after the run the new address answered `500` with `error code: 1104`; it has loaded since. Sam was given the steps for an iPhone and an Android phone: play a round by tilt, then again from the Home Screen icon. Sam said "All tests worked". The steps were not reported one by one.
