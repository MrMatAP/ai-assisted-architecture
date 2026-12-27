---
name: version-bump
description: Change the major.minor version of an AI-Assisted Architecture instance in aia.json, in a pull request of its own on aia/version-<x.y>. Use for "bump the version", "new major version" or "start version 2.0".
---

# /aia:version-bump

Specified in `docs/skills/version-bump.md` of the methodology (ADR-23). Read `${CLAUDE_PLUGIN_ROOT}/RULES.md`
first. `aia` means the launcher `node "${CLAUDE_PLUGIN_ROOT}/scripts/aia.mjs" --project "${CLAUDE_PROJECT_DIR}"`.

1. Warn, without refusing, when `gh api user --jq .login` is not `roles.lead_architect` in `aia.json`.
2. Ask: major or minor, and the reason.
3. `git fetch origin --tags && git switch -c aia/version-<next> origin/main`, where `<next>` is the version the bump
   gives.
4. `aia version-bump <major|minor>` writes `version` and refuses one lower than the latest release's major.minor.
   Micro is never set here: the build takes it from its run number.
5. `aia verify --base origin/main`, then commit `Version <next>`, push, and
   `gh pr create --title "Version <next>" --body "<reason>"`. Never merge it.
