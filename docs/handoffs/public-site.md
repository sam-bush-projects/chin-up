---
spec: docs/specs/public-site.md
---

# public-site: handoff

## Plan

Reviewed 2026-12-27 by the main session.

### AC → test map

- AC-1, AC-2, AC-3: unit, `packages/web/test/public-site.test.ts`.
- AC-4 (Vite build in memory), AC-5 (config shape): unit, `packages/web/test/publish-config.test.ts`.
- AC-6, AC-7: live procedures.

### Slice 1

- Test: `openApp` from `test/open-app.ts`, unchanged. AC-1: `/` and `/?decks` give `dataset.screen` `decks`, `#new`, and every starter deck, with the same text. AC-2: the `<title>` in `index.html` is exactly `Chin Up`, parsed as `iphone-tip.test.ts` AC-3 does. AC-3: `/?tilt` shows `#angle` and `#status`; `/?round` is `ready`; a shared link (`packDeck`) shows the preview. The AC-3 checks may pass before the change: they guard against regressions.
- `packages/web/src/app.ts`: hash, then `round`, then `tilt` opens `mountPage`, and everything else opens `mountDecks`.
- `packages/web/index.html`: the title only. The robots tag stays until slice 2.
- Docs: `packages/web/AGENTS.md`, and Status in `AGENTS.md` (18,000-byte cap).

### Slice 2

- `packages/web/package.json`: `yaml` (the version the harness uses) and `wrangler`, exact dev dependencies.
- AC-4 test: Vite `build()` with `write: false`, in the default mode and with `mode: "public"`; a node test environment and a longer timeout. AC-5 test: every workflow is parsed, and only `publish.yml` runs `wrangler`, twice.
- `packages/web/vite.config.ts` (new): a plugin emits `_headers`, always with `no-transform`, and adds `noindex` (header and meta tag) unless the mode is `public`. So a plain build stays hidden. Remove the robots tag from `index.html` and delete `public/_headers`.
- `packages/web/wrangler.jsonc`: the top level stays the test Worker; `env.public` is the Worker `chin-up` at `chinup.samuelbush.me`.
- `.github/workflows/publish.yml`: a `test` job on a push to `main`, and a `public` job on a run by hand, only when the ref is `main`. Setup as in `ci.yml`, a token check before the deploy, secrets only in the steps that need them, one concurrency group per site without cancelling.
- Docs: `docs/setup.md` (both secrets, AC-6, AC-7), `packages/web/AGENTS.md`, the Architecture map in `AGENTS.md`.
- Before the PR: `wrangler deploy --dry-run` for both, `pnpm test:e2e`, /security-review. From memory, so check in the docs: Wrangler's inherited keys and empty `--env`, and which config Vitest prefers.

### Slice 3

Docs only: Sam presses the button; record AC-6 and AC-7, close the spec, delete this file.

### Answers to the plan's questions

- Wrangler is an exact dev dependency, so the lockfile fixes the code that handles the token.
- A run by hand on another branch skips the job.
- The title is the `<title>` only; the deck list keeps its `Decks` heading.
- Risk for slice 2's PR: someone with write access could remove the branch guard on a branch. A GitHub environment limited to `main` would close that, as a human step.
- Sam must set both secrets before slice 2 merges, or each merge gives a red `publish` run.

## Slices

| #   | State       | Branch                         | PR  |
| --- | ----------- | ------------------------------ | --- |
| 1   | in review   | `claude/project-thread-y1aon9` |     |
| 2   | not started |                                |     |
| 3   | not started |                                |     |

## Next session

Start line: `Build slice 2 of docs/specs/public-site.md`, in a new session from latest main.

Now: branch `claude/project-thread-y1aon9`, nothing uncommitted, last `pnpm check` passed, next action: queue slice 1's PR when its checks are green, then build slice 2.

Read: this file, the spec, `packages/web/AGENTS.md`.

Lessons: `iphone-tip`'s rework (#71) merged first and is merged in here; its AC-3 test reads `index.html`, so keep both `apple-mobile-web-app-*` tags. `AGENTS.md` is 10 bytes under its cap, so slice 2 must trim something there before it adds `publish.yml` to the Architecture map.
