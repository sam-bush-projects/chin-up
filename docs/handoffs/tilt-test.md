---
spec: docs/specs/tilt-test.md
---

# tilt-test: handoff

## Plan

Approved 2026-12-26 by Sam, with the spec.

- `packages/web/src/tilt.ts`: `facingAngle()` and `createDetector()`, no DOM. Tests: AC-1, AC-2 in `tilt.test.ts`.
- `packages/web/src/permission.ts`: `startTilt()`: permission inside the tap, one listener, 1-second sensor check, status texts. A reading with null angles is not a reading. `Tilt on` shows on permission, changes after 1 second without a reading, and returns if one arrives later. Tests: AC-3 in `permission.test.ts`.
- `packages/web/src/page.ts`: the page; tilt and buttons share one `record()`. Tests: AC-4 in `page.test.ts` (happy-dom).
- Slice 2, `packages/web/src/word-direction.ts`: right edge up is `-cos(beta) * sin(gamma) > 0`, not the sign of gamma alone. Keep the last direction past 45 degrees, on a null reading, or when neither long edge is clearly up. Tests: AC-6 in `word-direction.test.ts`.
- Slice 1 touches more than 4 source files because it sets up the package. It stays one slice: a part of it could not be tried on a phone.
- Watch in AC-7: Android can lock rotation in landscape, which could show the word upside down. Fixing that needs a spec change.

## Slices

| #   | State       | Branch                         | PR  |
| --- | ----------- | ------------------------------ | --- |
| 1   | in review   | `claude/project-thread-6f86x5` | #31 |
| 2   | not started |                                |     |

## Next session

Start line: `Build slice 2 of docs/specs/tilt-test.md`, in a new session from latest main.

Now: branch `claude/project-thread-6f86x5` (PR 31, slice 1), nothing uncommitted, last `pnpm check` passed, next action: merge PR 31 once its checks are green, then open slice 2's PR.

Read: this file, the spec, `packages/web/AGENTS.md`.

Lessons:

- Cloudflare adds a bot-check script to every HTML page on this domain unless `Cache-Control` has `no-transform`. After publishing, compare the live HTML with `dist/index.html`.
- First Android try, 2026-12-26: tilt fired both ways, but the window stayed upright and Sam said "The ui is vertical instead of horizontal". So slice 2 turns the whole page (word, buttons, status line), not only the word. Update the spec's Word direction rule with Sam's request in that slice.
- Looking down at the phone is about +45 degrees, so lowering it to read the counts can add a Pass. In AC-5 and AC-7, read the counts with the phone still upright.
- Commits must be signed. In a cloud session they are signed automatically as Claude. On Sam's VM the sandbox hides the signing key, so Sam runs `git commit` there.
- CI fix round 1 of 2 on PR 31: the harness e2e tests run `pnpm check` in a repo copy with linked `node_modules`, and there Vite would not load the network guard for the happy-dom tests. `server.fs.strict: false` in `packages/web/vitest.config.ts` fixes it. Run `pnpm test:e2e` before the push when a package's test setup changes.
