# Chin Up

A free party guessing game for your phone. Hold the phone to your forehead, let your friends shout clues, and guess the word. Tilt down for correct, or up to pass. Write your own decks and share them by link.

**Status:** not built yet. The first version is planned for January 1, 2027.

## How it's built

- A TypeScript web app, hosted as static files on Cloudflare. No server, database or accounts.
- Built by AI coding agents under human review. The harness (specs, checks, agents and rules) comes from [ai-bootstrap](https://github.com/sam-bush-projects/ai-bootstrap).

## Work on it

1. Run `pnpm install`, then `pnpm check`. It needs Node 26 and pnpm.
2. Do the human setup in [`docs/setup.md`](docs/setup.md) before the first feature.
3. Add the project's own sensitive paths to `.github/security-paths.txt`. A change to a listed path needs a security review before the push.
4. Start your first feature by describing it. A new idea starts with the `grill-me` interview, unless you say skip, and `write-spec` then drafts the spec from the agreed brief.

- Rules for agents: [`AGENTS.md`](AGENTS.md)
- Specs: [`docs/specs/`](docs/specs/README.md)
- Harness decisions: [`docs/harness-plan.md`](docs/harness-plan.md)
