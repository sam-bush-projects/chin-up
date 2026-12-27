---
spec: docs/specs/public-site.md
---

# public-site: handoff

## Plan

Reviewed 2026-12-27 by the main session.

### AC → test map

- AC-1, AC-2, AC-3: unit, `packages/web/test/public-site.test.ts`.
- AC-4 (Vite build in memory), AC-5 (config shape): unit, `packages/web/test/publish-config.test.ts`.
- AC-8 (approved 2026-12-27): same file. Runs each job's own `run:` steps in order with stub `corepack` and `pnpm` commands, stopping at the first failure as GitHub does, and checks that a failed build or a missing secret never reaches the deploy.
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
- Before the PR: `wrangler deploy --dry-run` for both, `pnpm test:e2e`, /security-review. Checked 2026-12-27 in Cloudflare's docs and with `--dry-run` on Wrangler 4.177.0: `name`, `compatibility_date`, `assets`, `routes`, `workers_dev` and `preview_urls` are inherited, so `env.public` overrides only `name` and `routes`. `--env=""` picks the top level, `--env=public` the public Worker. Vitest uses `vitest.config.ts` over `vite.config.ts`.
- `wrangler` and `yaml` are installed. The public build is `vite build --mode public`; the test build has no mode. Both jobs run on the same steps: checkout, Node, corepack, install, build, token check, deploy.
- The Cloudflare token needs Workers Scripts edit (account) and Workers Routes edit (`samuelbush.me` only). Not limited to one Worker: slice 3 creates the Worker `chin-up`.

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
| 1   | merged      | `claude/project-thread-y1aon9` | #72 |
| 2   | in review   | `claude/project-thread-crlewm` | #74 |
| 3   | not started |                                |     |

## Next session

Start line: `Build slice 3 of docs/specs/public-site.md`, in a new session from latest main.

Now: branch `claude/project-thread-crlewm`, nothing uncommitted, last `pnpm check` passed, next action: Sam saves both Cloudflare secrets, then queue slice 2's PR when its checks are green.

Read: this file, the spec, `packages/web/AGENTS.md`, `docs/setup.md`.

Lessons: the first merge after the secrets are set runs AC-6: read the `publish` run, then compare the live script file with that commit's build. `AGENTS.md` is 4 bytes under its cap. `publish.yml` has never run on GitHub before slice 2 merges.
