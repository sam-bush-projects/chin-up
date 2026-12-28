---
spec: docs/specs/offline.md
---

# offline: handoff

## Plan

Reviewed 2026-12-27 by the main session.

### AC → test map

- AC-1 to AC-5: unit, `packages/web/test/offline.test.ts`. AC-1 to AC-4 use real Vite builds in temp directories and run the built `sw.js` with fake caches and fetch, so they test what ships.
- AC-6, AC-7: live procedures.

### Design

- The page only registers `/sw.js`, from `app.ts`. The worker is `sw.ts` (events) plus `offline-store.ts` (rules: whole version or none, what is answered, what is kept). Page code never imports `offline-store.ts`: a shared chunk would put an `import` in `sw.js`, a classic script.
- `sw.js` has a fixed name at the site root. A plugin in `vite.config.ts` reads the finished output directory in `writeBundle` and prepends one line to it: `self.VERSION = {"name":"…","files":{"/":"sha256-…",…}};`. `index.html` is listed as `/`. Left out by name: `_headers`, `link.png`, `fonts/OFL.txt`, `sw.js`, dotfiles. `name` is a hash of the list and the worker's code.
- Store: fetch each path with `{ integrity, cache: "no-cache" }`, wait for all, then put all. On any error delete that cache and rethrow, so the install fails and the earlier worker stays. Then `skipWaiting()`. No `clients.claim()`.
- Answer: not a GET, or another origin: don't call `respondWith`. Else look up by pathname, with `ignoreVary`. A miss or a cache error goes to the network.

### Slice 1

- Tests: `test/offline.test.ts` with two builds, A (the site) and B (`publicDir` is a temp copy with one font byte changed). The fake fetch checks `init.integrity`, as browsers do. A missing `sw.js` is a clear assertion, not a crash in `beforeAll`. AC-1 works out the needed files itself, from the built HTML, CSS and manifest. AC-3: a file fails to download, doesn't match, or can't be stored. AC-5: another site, a POST, a normal same-site read; `navigator.serviceWorker` missing, `register` rejecting, a getter that throws, and `register` called with `/sw.js`. `test/open-app.ts` takes an optional `serviceWorker`; `test/fake-window.ts` gets its type.
- Source: `src/offline-store.ts`, `src/sw.ts` (a small interface for the worker's `self`: the `WebWorker` lib clashes with `DOM`), `vite.config.ts` (`build.rolldownOptions`, two inputs, `sw.js` unhashed), `src/app.ts` (register after the page is mounted; no throw or rejection escapes).
- Docs: `packages/web/AGENTS.md`, the spec index row, this file. Not the root `AGENTS.md`: it is 4 bytes under its cap.
- Before the PR: a quick Playwright run against `vite preview`, offline after one visit. The fakes can't prove real integrity checks or registration.

### Slice 2

- Tests: AC-4, with two more builds whose script changes. A then B: `/` is B's, and A's hashed script still answers offline. After C, A is gone and B's still answers. A, B, then A again keeps B. A half-stored leftover is never kept in place of the real one before.
- `src/offline-store.ts`, `store`: download every file first, then delete any cache of the same name, then put, with `/` last. So a cache with `/` is complete, cache order is creation order, and a failed download touches nothing. A failed put still deletes that cache.
- `removeOthers` becomes: keep the own version and the newest other complete one. `answer`: look in the own cache, then in any other (a hashed file is the same in each), then the network.
- Cleared files, the question from PR 80: the spec says one visit with a connection stores them again, but files are stored only at install. So when `/` is asked for and the own cache has no `/`, store the version again in the background (`waitUntil`), without delaying or failing the answer. Test under AC-2: caches emptied, worker kept, one visit online, then offline works; and the same visit offline, or with a newer site, fails nothing.
- Then AC-6 with a throwaway Playwright script, results in the spec; the index row becomes `approved (AC-7 pending after merge)`.

### Answers to the plan's questions

- `look` slice 3 is merged (PR 79), so the icons are in the list.
- AC-4's "its own files": the font, icons and manifest keep fixed names. Leave them so; test with the hashed script. An old page can only get a newer copy of the same font.
- `vite dev` has no worker, so registration fails there without a message.
- Don't publish the public site between the slices.

## Slices

| #   | State     | Branch                         | PR  |
| --- | --------- | ------------------------------ | --- |
| 1   | merged    | `claude/project-thread-gupw3y` | 80  |
| 2   | in review | `claude/project-thread-f3p6ts` |     |

## Next session

Start line: `Record the live results of docs/specs/offline.md`, in a new session from latest main, once slice 2 is merged and Sam has tried AC-7 on both phones.

Now: branch `claude/project-thread-f3p6ts`, nothing uncommitted, last `pnpm check` passed, next action: queue slice 2's PR when its checks are green.

Read: the spec and its row in `docs/setup.md`.

Lessons:

- Vite 8 copies `public/` before `writeBundle`, so the list sees every file. A build with `write: false` skips the plugin.
- Playwright's `waitForFunction` doesn't wait for an async check: ask in a loop with `evaluate`.
- After AC-7 passes, set the spec to `implemented`, its rows in the index and `docs/setup.md` to done, and delete this file.
