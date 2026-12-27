# Human setup ledger

Every step only a human can do, in one place. An agent never does these steps; it gives the command, and after the human runs it, checks the result with the Verify command and updates this file.

- A PR that needs a new human step adds a row here, as well as listing it under Risks.
- State is as last verified. Update the date when you check.
- `pnpm setup:check` checks the repository settings below (ruleset, secret scanning, labels, auto-merge) and lists pending live procedures. Run it where `gh` is signed in; the sandbox hides `GH_TOKEN`.

## Repository settings

Last verified 2026-12-26 against `sam-bush-projects/chin-up`, with `pnpm setup:check`: 5 ok, 0 fail. It does not check the `template-sync` label, which `gh api` confirmed. `pnpm setup:check` skips the template flag, because this repo is not a template.

| Step                                                                       | Command (human)                                                                                                                                                                                                                                                                                                                           | Verify (anyone)                                                                                                                                                                       | State                                                    |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Apply the `main` ruleset from the file                                     | No ruleset yet: `gh api -X POST repos/sam-bush-projects/chin-up/rulesets --input docs/github/ruleset-main.json`. One made in the UI: `gh api -X PUT repos/sam-bush-projects/chin-up/rulesets/<id> --input docs/github/ruleset-main.json`                                                                                                  | `gh api repos/sam-bush-projects/chin-up/rulesets/<id> --jq '[.rules[].type], .bypass_actors'` lists `deletion`, `non_fast_forward`, `pull_request`, `required_status_checks` and `[]` | done 2026-12-25 (ruleset `30527186`)                     |
| Require `pr-title` in the live `main` ruleset, after `pr-title.yml` merges | Run the command under "Require `pr-title`" below (ruleset `30527186`). Or in the UI: Settings, Rules, `main`, Require status checks, add `pr-title`                                                                                                                                                                                       | `gh api repos/{owner}/{repo}/rules/branches/main --jq '.[].parameters.required_status_checks[]?.context'` prints `check` and `pr-title`                                               | pending                                                  |
| Secret scanning and push protection                                        | `gh api -X PATCH repos/sam-bush-projects/chin-up -f "security_and_analysis[secret_scanning][status]=enabled" -f "security_and_analysis[secret_scanning_push_protection][status]=enabled"`                                                                                                                                                 | `gh api repos/sam-bush-projects/chin-up --jq .security_and_analysis` shows both `enabled`                                                                                             | done 2026-12-25                                          |
| `retro` label                                                              | `gh label create retro`                                                                                                                                                                                                                                                                                                                   | `gh label list --search retro`                                                                                                                                                        | done 2026-12-25                                          |
| `template-sync` label                                                      | `gh label create template-sync -R sam-bush-projects/chin-up`                                                                                                                                                                                                                                                                              | `gh label list -R sam-bush-projects/chin-up --search template-sync`                                                                                                                   | done 2026-12-25                                          |
| CI AI reviewer (optional, costs your plan)                                 | `claude setup-token`, then `gh secret set CLAUDE_CODE_OAUTH_TOKEN`; `gh label create ai-review`; `gh workflow enable ai-review.yml`                                                                                                                                                                                                       | `gh secret list` names the secret; `gh workflow list` shows `ai-review` active                                                                                                        | optional, not done                                       |
| Merge queue (optional, org-owned repos)                                    | `gh api -X POST repos/{owner}/{repo}/rulesets --input docs/github/ruleset-merge-queue.json`, only if the queue is off. Read the merge queue notes below first                                                                                                                                                                             | `gh api repos/{owner}/{repo}/rules/branches/main --jq '.[].type'` lists `merge_queue`                                                                                                 | on 2026-12-26 (ruleset `30547998`)                       |
| Allow auto-merge, if the merge queue is on                                 | `gh api -X PATCH repos/{owner}/{repo} -F allow_auto_merge=true`. Without it GitHub refuses `pnpm pr:queue`, even with the queue on                                                                                                                                                                                                        | `gh api repos/{owner}/{repo} --jq .allow_auto_merge` prints `true`                                                                                                                    | done (seen 2026-12-26)                                   |
| Claude credential for `conflict-autofix`                                   | `claude setup-token`, then `gh secret set CLAUDE_CODE_OAUTH_TOKEN` and paste the token (the CI AI reviewer uses the same secret)                                                                                                                                                                                                          | `gh secret list` names it                                                                                                                                                             | optional, not done; without it the workflow does nothing |
| Claude GitHub App for `conflict-autofix`                                   | Install https://github.com/apps/claude on the repository                                                                                                                                                                                                                                                                                  | The repository is listed in the app's installation settings                                                                                                                           | optional, not done                                       |
| `conflict-autofix` labels                                                  | `gh label create conflict-autofix-failed`; `gh label create no-conflict-autofix`                                                                                                                                                                                                                                                          | `gh label list` shows both (`--search conflict-autofix` misses one)                                                                                                                   | optional, not done                                       |
| Cloudflare secrets for `publish`, before `publish.yml` merges              | `gh secret set CLOUDFLARE_API_TOKEN -R sam-bush-projects/chin-up`, then `gh secret set CLOUDFLARE_ACCOUNT_ID -R sam-bush-projects/chin-up`, or add both at https://github.com/sam-bush-projects/chin-up/settings/secrets/actions/new. Token permissions: Workers Scripts edit on the account, Workers Routes edit on `samuelbush.me` only | `gh secret list -R sam-bush-projects/chin-up` names both                                                                                                                              | pending                                                  |

Use the ruleset file, not the GitHub UI. The UI is easy to leave half-saved, and the file is what pr-loop AC-9 tests.

Require `pr-title` (adds the check and keeps the ruleset's other live settings; safe to run twice):

```sh
gh api repos/{owner}/{repo}/rulesets/30527186 |
  jq '{name, target, enforcement, conditions, bypass_actors, rules} |
    (.rules[] | select(.type == "required_status_checks").parameters.required_status_checks) |=
      if any(.context == "pr-title") then . else . + [{"context": "pr-title"}] end' |
  gh api -X PUT repos/{owner}/{repo}/rulesets/30527186 --input -
```

A PR opened before `pr-title.yml` merged may wait for the check: edit its title to start it. Until the check is added, `pnpm setup:check` fails on `ruleset`: the file asks for more than the live rules have.

Merge queue notes:

- If the queue is a rule inside the `main` ruleset, don't `PUT` `ruleset-main.json` over it: the file has no queue rule, so it turns the queue off.
- `ruleset-merge-queue.json` sets a 15-minute check timeout, the same as the CI job timeout, so a slow or late-starting run can drop a PR from the queue. Consider raising it before you apply the file.
- To turn off a queue inside the `main` ruleset, remove the rule from the `main` ruleset. Never delete that ruleset: it also holds the branch protection. Where the queue came from the file, delete only its own `merge-queue` ruleset: `gh api -X DELETE repos/{owner}/{repo}/rulesets/<id>`.

## Machines and sessions

| Step                                               | Command (human)                                                                                                                                                                 | Verify                                                                                                                          | State                                                                                                           |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Node and pnpm on the bare `PATH` (pre-commit hook) | Link `node` and `pnpm` into `~/.local/bin`, or point `SIMPLE_GIT_HOOKS_RC` at a file that exports `PATH`                                                                        | `env -i PATH=/usr/bin:/bin sh -c 'command -v pnpm'` (or commit a no-op change)                                                  | `claude` VM, 2026-12-26: `git hook run pre-commit` passes from a normal shell; the bare `PATH` was not tested   |
| Sandbox dependencies (Linux)                       | `sudo apt-get install -y bubblewrap socat`                                                                                                                                      | `command -v bwrap socat`                                                                                                        | done on the `claude` VM (2026-12-26)                                                                            |
| Ubuntu 24.04+: let `bwrap` create user namespaces  | Give `bwrap` an AppArmor profile with `userns` (Ubuntu's [user namespace restriction](https://discourse.ubuntu.com/t/understanding-apparmor-user-namespace-restriction/58007))  | In a sandboxed Claude session, `git status` works                                                                               | done on the `claude` VM (2026-12-26): a sandboxed session in this repo runs `git status`                        |
| Cloud environment, single-repo sessions            | Add `apt-get install -y bubblewrap socat` to the environment's setup script                                                                                                     | A new cloud session on `main` starts                                                                                            | not needed for claude.ai project threads, which don't load `.claude/settings.json`                              |
| GitHub MCP token                                   | `read -rs GITHUB_MCP_PAT && export GITHUB_MCP_PAT` in the shell that starts Claude Code (scopes: GitHub MCP token, below)                                                       | `/mcp` in Claude Code shows `github` connected                                                                                  | not done for this repo                                                                                          |
| Remove an unexpected `.claude/settings.local.json` | Delete it if you didn't create it: it can auto-approve MCP servers                                                                                                              | `ls .claude/settings.local.json` fails                                                                                          | none on the `claude` VM (2026-12-26); check on each machine                                                     |
| Remote Control on the `claude` VM                  | Run `claude remote-control` in `~/repositories/chin-up`, not only in its parent folder: Claude Code loads `.claude/settings.json` (sandbox, hooks) from the folder it starts in | A thread's session on the VM starts in `chin-up`, `touch "$HOME/probe"` fails as read-only, and `/hooks` lists the repo's hooks | done 2026-12-26: a write to `$HOME` was refused, and `secrets-guard` denied a command. Run it again if it stops |
| Node 26                                            | None on the `claude` VM. Cloud threads start on Node 22: put a Node 26 from https://nodejs.org/dist/latest-v26.x/ first on `PATH`                                               | `node -v` prints `v26.`                                                                                                         | done on the `claude` VM (2026-12-26, v26.15.0); needed in each cloud thread                                     |
| Cloudflare connection for the tilt test page       | Connect Cloudflare in claude.ai's connector settings, with access to `samuelbush.me`                                                                                            | `curl -sI https://chinup-test.samuelbush.me` prints `x-robots-tag: noindex`                                                     | done: the page is published (2026-12-26)                                                                        |

Status line: the project `statusLine` replaces your own. To keep yours, set `statusLine` in `.claude/settings.local.json`; you lose the usage warning unless your script pipes its stdin to `.claude/hooks/run.sh statusline`.

## GitHub MCP token

- A fine-grained personal access token, for this repository only, with read-only permissions: Metadata, Contents, Issues, Pull requests, Actions.
- Load it into the shell that starts Claude Code:

  ```sh
  read -rs GITHUB_MCP_PAT && export GITHUB_MCP_PAT
  ```

- Never put the token in a file: not `.mcp.json`, not a dotfile, not `~/.bashrc`, not shell history.
- One exception (product owner, 2026-12-13): a token file outside every repo, such as `~/.config/claude-mcp/github-token`, read by a `claude` shell function at launch. It needs `chmod 600`, and the human's `~/.claude/settings.json` must deny reading it:

  ```json
  {
    "permissions": { "deny": ["Read(~/.config/claude-mcp/**)"] },
    "sandbox": { "filesystem": { "denyRead": ["~/.config/claude-mcp/"] } }
  }
  ```

  Excluded commands (`gh`, `git push`, …) run outside the sandbox and can still read it.

- Without `GITHUB_MCP_PAT` the server does not connect; the rest of the session works. Cloud sessions have no token and use `gh` as before.

## Pending live procedures

Copied from the template: a `done` row was proven in `sam-bush-projects/ai-bootstrap`, not here.

A spec stays `approved (… pending after merge)` until these are recorded in it. Each needs the setting or the machine named. Run them before starting the next layer, or note here why not.

| Spec                   | Criterion   | Needs                                                                                            | State                                               |
| ---------------------- | ----------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| hooks                  | AC-13       | A local session on `main` with the hooks loaded                                                  | done 2026-12-13                                     |
| mcp                    | AC-6        | A local session with `GITHUB_MCP_PAT` set                                                        | done 2026-12-13                                     |
| pr-loop                | AC-8 case 4 | The CI reviewer turned on (row above)                                                            | pending; skip while the reviewer is off             |
| pr-loop                | AC-9        | The ruleset applied from the file                                                                | done 2026-12-13                                     |
| guardrails             | AC-9        | A local sandboxed session (the `claude` VM)                                                      | done 2026-12-13 except step 8 (pending)             |
| guardrails             | AC-10       | Secret scanning and push protection on                                                           | done 2026-12-13                                     |
| learning-loop          | AC-11       | `retro` label, `gh workflow run retro.yml`                                                       | done 2026-12-13                                     |
| learning-loop          | AC-12       | A retro run with the `retro` skill                                                               | done 2026-12-13 (`docs/retros/2026-W50.md`, PR #19) |
| setup-check            | AC-7        | `pnpm setup:check` where `gh` is signed in, after merge                                          | done 2026-12-13: 5 ok, 0 fail, exit 0               |
| vertical-slices        | AC-12       | `pnpm retro:collect` where `gh` is signed in, after merge                                        | failed 2026-12-16 (PR 24 at 441 core lines)         |
| pre-push-review        | AC-10       | A local session on the `claude` VM with the hooks loaded                                         | done 2026-12-16                                     |
| agent-commits          | AC-5        | `pnpm retro:collect` after merge, `gh` signed in                                                 | done 2026-12-16                                     |
| merge-main-before-push | AC-5        | A local session on the `claude` VM with the hooks loaded, after merge                            | pending                                             |
| tilt-test              | AC-5        | The test address published; an iPhone and an Android phone                                       | done 2026-12-27                                     |
| tilt-test              | AC-7        | Slice 2 published; the same two phones                                                           | done 2026-12-27                                     |
| play-round             | AC-10       | Slices 2-4 published at chinup-test.samuelbush.me/?round; iPhone and Android                     | done 2026-12-27                                     |
| iphone-tip             | AC-4        | Published at chinup-test.samuelbush.me/?round; an iPhone                                         | done 2026-12-27                                     |
| iphone-tip             | AC-6        | Slice 2 published; the same address in a Messenger chat on an iPhone                             | done 2026-12-27                                     |
| session-per-slice      | AC-7        | Next spec's 2+ slices, each in a new session, after merge                                        | pending                                             |
| cross-pr-conflicts     | AC-6        | Two open PRs that conflict, `pr-conflicts` workflow run, after merge                             | pending                                             |
| cross-pr-conflicts     | AC-8        | The queue on (row above) and two scratch PRs, after merge                                        | pending                                             |
| conflict-autofix       | AC-5        | The `conflict-autofix` rows above, then scratch PRs, after merge                                 | done 2026-12-23                                     |
| template-sync          | AC-8        | job-alerts' port merged and its `template-sync` label (row above)                                | pending                                             |
| model-selection        | AC-5        | One slice built in a local session on Opus, after slice 1 merges                                 | pending                                             |
| agent-queue            | AC-7        | A green PR the human asked to queue, in a cloud thread; the same for a draft                     | done 2026-12-23 (PRs 76, 79 and 82)                 |
| context-budget         | AC-5        | Read `merge-guard.mjs`; an `InstructionsLoaded` hook logs `hooks.md`                             | done 2026-12-23 (container hook log, cloud thread)  |
| grill-me               | AC-5        | `/grill-me <idea>` with a real idea in Claude Code in this repo, after merge                     | pending                                             |
| review-verdicts        | AC-5        | A scratch branch with an unsafe workflow; start at `open-pr` step 7                              | pending                                             |
| review-verdicts        | AC-10       | Remove, then restore, the `Reviewer (in session)` line of an open PR                             | done 2026-12-26 (PR 7)                              |
| review-verdicts        | AC-13       | CI reviewer on; a human labels `ai-review` a PR that breaks a criterion                          | pending                                             |
| refactor-step          | AC-8        | The next slice built with `/implement-spec`, after slice 1 merges                                | done 2026-12-26                                     |
| approval-rules         | AC-5        | The next approved spec built in a cloud thread, after merge                                      | pending                                             |
| commit-conventions     | AC-7        | `pr-title` required (row above); a human opens a draft PR with a bad title                       | pending                                             |
| retro-collect-accuracy | AC-5        | `pnpm retro:collect --since 2026-12-25` after merge, `gh` signed in                              | done 2026-12-27                                     |
| usage-handoff          | AC-6        | Trusted local Pro or Max session, after merge; `check` fails at 1: restore                       | pending                                             |
| share-deck             | AC-5        | Slice 1 published at chinup-test.samuelbush.me/?decks; two phones                                | done 2026-12-27                                     |
| look                   | AC-4        | `Penguin` (/?round) and `Riding a roller coaster` (/?round&deck=act-it-out), 10 feet away        | pending                                             |
| public-site            | AC-6        | The secrets above; `curl -sI https://chinup-test.samuelbush.me` and its script file, after merge | pending                                             |
| public-site            | AC-7        | A human runs `publish` on `main`; an iPhone and an Android phone                                 | pending                                             |
