---
name: handoff
description: Hand off components and flows of an AI-Assisted Architecture instance to engineering. Records the engineer, runtime contacts and handed_off in their spec sources on an aia/handoff-<id> branch, runs the readiness check, and raises the "Hand off" pull request. Use for "hand off", "ready for engineering" or "assign an engineer".
---

# /aia:handoff

Specified in `docs/skills/handoff.md` of the methodology (ADR-9, ADR-12). Read `${CLAUDE_PLUGIN_ROOT}/RULES.md`
first. `aia` means the launcher `node "${CLAUDE_PLUGIN_ROOT}/scripts/aia.mjs" --project "${CLAUDE_PROJECT_DIR}"`.

1. Ask which elements to hand off. For a flow, offer the internal components it touches that are not handed off yet
   (readiness criterion 7).
2. `git fetch origin && git switch -c aia/handoff-<first-id> origin/main`.
3. For each element, ask for its engineer (a GitHub login) and, for a component, its runtime
   contacts (Ops team, Ops head, hotline; `runtime_defaults` in `aia.json` fill what is left out). Suggest the experts
   on the roster for its disciplines, those for `operations` included. Accept a login that `gh api users/<login>` does not know, or a team name, with a
   warning.
4. `aia handoff --id <id> --engineering <login> [--ops-team …] [--ops-head …] [--hotline …]` for each element.
5. `aia verify --base origin/main --readiness auto --github --out build`. If any **AIA-E014** remains, **stop**. List
   the failing criteria per element and leave the branch for the participant to fix or abandon.
6. Commit (`Hand off: <ids>`), then follow `/aia:merge`. The title is `Hand off: <ids>`, and the lead architect's
   approval declares the hand-off. Once it merges, the build publishes each element's `eng-spec` issue.
