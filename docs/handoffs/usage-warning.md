---
spec: none
---

# usage-warning: handoff

Follow-ups from the live check of `docs/specs/usage-handoff.md` (AC-6, 2027-01-01). That spec is closed.

## Next session

Now: no branch; nothing uncommitted; `pnpm check` passed on main; next action: wait for the template to settle both points below, then port them here.

1. Claude can ignore the reminder in its reply, as in the first of two runs. Idea: the reminder asks Claude to name the limit in its reply, even with nothing to hand off.
2. Near a limit, `stop-check` can block the stop that `usage-watch` asks for, and Claude then works on the failing check. A human decides which one wins.

Both files came from the template (`sam-bush-projects/ai-bootstrap`), so the change starts there, with a spec change that Sam approves.
