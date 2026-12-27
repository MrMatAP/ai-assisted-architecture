---
name: fix
description: Make a small fix to an AI-Assisted Architecture instance without an issue, such as a typo, a broken link or a missing description, on an aia/fix-<slug> branch. Sends structural changes back to the full workflow. Use for "small fix", "fix a typo" or "quick correction".
---

# /aia:fix

Specified in `docs/skills/fix.md` of the methodology (ADR-14). Read `${CLAUDE_PLUGIN_ROOT}/RULES.md` first. `aia`
means the launcher `node "${CLAUDE_PLUGIN_ROOT}/scripts/aia.mjs" --project "${CLAUDE_PROJECT_DIR}"`.

1. Ask for a short description of the fix. It becomes the slug and the pull request title, `Fix: <description>`.
2. `git fetch origin && git switch -c aia/fix-<slug> origin/main`.
3. Make the changes the participant asks for, showing each before writing it. Never under `docs/architecture/`.
4. `aia verify --base origin/main --branch aia/fix-<slug>`. If it reports a structural change without an ADR
   (AIA-E003), **stop**: the change needs an issue and the full workflow (`/aia:discover`, `/aia:start`). Offer to open
   the issue, and leave the branch for the participant to delete.
5. Commit with the message `Fix: <description>`. `/aia:merge --description "<description>"` raises its pull request,
   which closes no issue.
