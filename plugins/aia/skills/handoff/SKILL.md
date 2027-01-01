---
name: handoff
description: Hand off components and flows of an AI-Assisted Architecture instance to engineering. Records the engineer, runtime contacts and handed_off in their spec sources on an aia/handoff-<id> branch, runs the readiness check, and raises the "Hand off" pull request. Use for "hand off", "ready for engineering" or "assign an engineer".
---

# /aia:handoff

Specified in `docs/skills/handoff.md` of the methodology (ADR-9, ADR-12). Read `<skill>/references/RULES.md`
first, where `<skill>` is the folder of this file. `aia` means the launcher `node "<skill>/scripts/aia.mjs"`.

1. Ask which elements to hand off. For a flow, offer the internal components it touches that are not handed off yet
   (readiness criterion 7).
2. `git fetch origin`. If `aia/handoff-<first-id>` exists locally, from an earlier refused run, switch to it and go on
   from its spec edits (ADR-98); otherwise `git switch -c aia/handoff-<first-id> origin/main`.
3. For each element, ask for its engineer (a GitHub login) and, for a component, its runtime
   contacts (Ops team, Ops head, hotline; `runtime_defaults` in `aia.json` fill what is left out). Suggest the experts
   on the roster for its disciplines, those for `operations` included. Accept a login that `gh api users/<login>` does not know, or a team name, with a
   warning.
4. `aia handoff --id <id> --engineering <login> [--ops-team …] [--ops-head …] [--hotline …]` for each element.
5. `aia verify --base origin/main --readiness auto --github --out build`, and report the line that says whether the
   GitHub checks ran; without them, criteria 3 and 6 are not checked. If any **AIA-E014** remains, commit the spec edits
   (`Hand off: <ids> (not ready)`), do not push, and **stop**. List the failing criteria per element, and tell the
   participant to fix them and run `/aia:handoff` again, which resumes on this branch (ADR-98).
6. Commit (`Hand off: <ids>`), then follow `/aia:merge`. The title is `Hand off: <ids>`, and the lead architect's
   approval declares the hand-off. Once it merges, the build publishes each element's `eng-spec` issue.
