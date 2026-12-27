---
id: ADR-24
date: 2026-12-27
issue: 24
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# The plugin offers its skills, each specified in its own file and bound by common rules

The plugin must be buildable from this repository without re-reading every decision, and participants should meet the
same behaviour in every skill. Each skill is therefore specified in its own file under `docs/skills/`, under the same
headings. This ADR holds only the rules all skills share and the index. Skills are named after the plugin,
`/aia:<skill>`, because the plugin namespaces them; this renames the `aia-<skill>` names of the earlier decisions. The
build is CI, not a skill.

## Index

| Skill                                            | For                                                         |
|--------------------------------------------------|-------------------------------------------------------------|
| [`/aia:bootstrap`](../skills/bootstrap.md)       | setting up, reconfiguring and upgrading an instance         |
| [`/aia:discover`](../skills/discover.md)         | charting maps and grilling a ticket to its resolution       |
| [`/aia:start`](../skills/start.md)               | a decision branch with the drafted ADR and source changes   |
| [`/aia:catchup`](../skills/catchup.md)           | bringing the latest `main` into a branch                    |
| [`/aia:verify`](../skills/verify.md)             | consistency findings                                        |
| [`/aia:preview`](../skills/preview.md)           | the complete documentation, rendered locally                |
| [`/aia:merge`](../skills/merge.md)               | raising or updating a pull request                          |
| [`/aia:fix`](../skills/fix.md)                   | a small fix without an issue                                |
| [`/aia:handoff`](../skills/handoff.md)           | a hand-off pull request                                     |
| [`/aia:version-bump`](../skills/version-bump.md) | the architecture version's major.minor                      |
| [`/aia:feedback`](../skills/feedback.md)         | a methodology issue from an instance, leak-checked (ADR-25) |

Each specification has the headings: Purpose and who uses it; Preconditions; Reads; Writes; Asks; Refuses or stops
when; Runs; Leaves behind.

## Rules for every skill

- **Tooling:** run only through the launcher,
  `node "${CLAUDE_PLUGIN_ROOT}/scripts/aia.mjs" --project "${CLAUDE_PROJECT_DIR}" <command>`.
- **Outputs:** never write under `docs/architecture/`; only the build does.
- **Git:**
  - never push to `main`
  - never merge a pull request; reviewers or auto-merge do
  - merge `main` into a branch, never rebase
- **Branches:** a skill that writes files refuses to run on `main`; `/aia:start`, `/aia:fix`, `/aia:handoff`,
  `/aia:version-bump` and `/aia:bootstrap` create their own branch first (ADR-14).
- **Conflicts:** shown one at a time with a proposed resolution that the participant confirms; never resolved
  automatically, never by rewriting another participant's ADR; aborting leaves the branch as it was.
- **Pins:** warn when the plugin, the tooling and the pins in `aia.json` disagree.
- **Questions:** asked in numbered rounds with a recommendation each; a skill acts only after the participant confirms.
- **Identity:** write to GitHub only under the participant's own identity, and record whoever a facilitator answered
  for (ADR-11).

## Decided with the catalogue

- `/aia:discover` is the methodology's own adaptation of wayfinding, grilling and domain modelling (Matt Pocock's
  skills, MIT licence, credited in the plugin), pinned with the methodology rather than depending on another plugin. A
  local grilling keeps its rounds in `build/grilling/<issue>.md` so it can be resumed.
- `/aia:start` drafts the ADR and the changes to the other sources from the resolution comment.
- `/aia:verify` locally includes AI advice by default; `--no-ai` skips it.
- `/aia:merge` refuses while an introduced error is neither resolved nor deferred.
- `/aia:bootstrap` also upgrades the methodology, moving `methodology` in `aia.json`, the workflow stubs' commit hash
  and the marketplace `ref` together on `aia/bootstrap`.
- `/aia:handoff` suggests owners from the roster's experts for the element's disciplines.
- The plugin is installed in two steps (README, Getting started): once per user from the marketplace, then once per
  clone at project scope, pinned by the settings `/aia:bootstrap` writes.

## Considered Options

- **Keeping the `aia-` prefix**: `/aia:aia-verify` repeats itself.
- **One ADR holding every specification**: too long to read or review.
- **Depending on the upstream wayfinder, grilling and domain-modeling plugin**: its versions are not pinned with the
  methodology, and the adaptations of ADR-11 would live in instructions outside the plugin.
- **A separate `/aia:upgrade`**: the upgrade touches the same files as bootstrap and uses its branch.
