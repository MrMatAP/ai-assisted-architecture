# Reference

This page is for looking things up. Concepts are explained on the [Concepts](concepts.md) page.

This page covers:

- the skills and the agents they are packaged for
- the branches the skills create, and the labels
- the files and folders of an instance, and the instance config
- spec sources and user stories
- findings and their severities
- where to read more

## Skills

Every skill is named `/aia:<skill>`. All of them follow the same rules: they run the tooling at the release pinned in
`aia.json`, never write under `generated/`, never push to `main` or merge a pull request, bring `main` into a
branch by merge and never by rebase, never force-push, ask in numbered rounds with a recommendation per question, and
act only after you confirm. A skill that writes files refuses to run on `main`.

| **Skill**           | **Run from**    | **What it does**                                                                                                  | **Used by**        |
|---------------------|-----------------|-------------------------------------------------------------------------------------------------------------------|--------------------|
| `/aia:bootstrap`    | any branch      | Sets up an instance, changes its configuration or upgrades its methodology release through an interview           | Lead architect     |
| `/aia:discover`     | any branch      | Charts a map, or claims a ticket and grills it to a resolution, locally by default or on the issue when asked     | Lead architect, Participant |
| `/aia:start`        | any branch      | Takes a resolved issue, creates its branch and drafts the ADR and the other sources                               | Participant        |
| `/aia:catchup`      | an `aia/*` branch | Merges the latest `main` into the branch, runs `/aia:verify` and reviews narrative the merge changed (advice)   | Participant        |
| `/aia:verify`       | any branch      | Checks consistency and reports errors, warnings and AI advice                                                     | Everyone           |
| `/aia:preview`      | any branch      | Renders the complete documentation of the current branch into `build/preview`                                     | Participant, facilitator |
| `/aia:merge`        | an `aia/*` branch | Merges `main` in, verifies, then raises the pull request or updates it                                            | Participant        |
| `/aia:fix`          | any branch      | Starts a small fix without an issue                                                                               | Participant        |
| `/aia:handoff`      | any branch      | Opens a hand-off pull request: records the engineer and the runtime contacts and runs the readiness check                                        | Lead architect     |
| `/aia:version-bump` | any branch      | Bumps the architecture version's major or minor and opens its pull request                                        | Lead architect     |
| `/aia:unclaim`      | any branch      | Releases a claim: unassigns an issue and says so in a comment; refuses a closed issue or an open closing pull request | Participant, Lead architect |
| `/aia:feedback`     | any branch      | Drafts a question or proposal about the methodology in generic terms and files it after confirmation              | Everyone           |

The build, which regenerates the outputs, is part of CI and not a skill.

## Agents

The skills are written once, in the Agent Skills format, and the `aia` plugin is packaged for three agents (ADR-77).

| **Agent**      | **State**                        | **Pinned by bootstrap**                                  |
|----------------|----------------------------------|----------------------------------------------------------|
| Claude Code    | supported and tested             | yes, in `.claude/settings.json`                          |
| GitHub Copilot | packaged, not yet tested         | not yet ([issue 83](https://github.com/MrMatAP/ai-assisted-architecture/issues/83)) |
| Codex CLI      | packaged, untested, no tester    | not yet ([issue 82](https://github.com/MrMatAP/ai-assisted-architecture/issues/82)) |

An instance may delete the pin of an agent it does not use; upgrades and configuration changes leave it deleted and
move only the pins present. Bootstrap writes the agent instructions into `AGENTS.md`, which all three read. In Codex
CLI the narrative reviewer cannot be limited to read-only tools; its instructions forbid edits, and the session's sandbox is the only other guard.

> **Note** one machine runs one methodology release at a time. Claude Code keeps one `aia` marketplace per user, so the
> plugin follows the instance whose marketplace was added last. Instances on one machine should pin the same release.
> After upgrading one of them, upgrade the others too, or reinstall the plugin from an instance's pin before working
> in it. The launcher warns when the plugin's release differs from the instance's pin, and prints the commands.

## Branches

| **Branch**                          | **Created by**      | **Purpose**                                  |
|-------------------------------------|---------------------|----------------------------------------------|
| `aia/<issue>-<slug>`                | `/aia:start`        | a decision                                   |
| `aia/<issue>.<n>-<slug>`            | `/aia:start`        | one part of an issue split into several ADRs |
| `aia/fix-<slug>`                    | `/aia:fix`          | a small fix without an issue                 |
| `aia/handoff-<first-id>`            | `/aia:handoff`      | a hand-off                                   |
| `aia/version-<major>.<minor>`       | `/aia:version-bump` | a change of the architecture version         |
| `aia/bootstrap`                     | `/aia:bootstrap`    | setting up the instance                      |
| `aia/bootstrap-settings-<yyyymmdd>` | `/aia:bootstrap`    | reconfiguring the instance                   |
| `aia/upgrade-<x.y.z>`               | `/aia:bootstrap`    | upgrading to a methodology release           |
| `integration/<timestamp>`           | the build           | regenerated outputs                          |

Pull request titles are `ADR-<n>: <title>`, `Fix: <description>`, `Hand off: <ids>` and `Version <x.y>`. The build's own pull request is titled `Build vX.Y.Z`. A pull request is
squash-merged into one commit, with a `Co-authored-by` line for each contributor who has a GitHub login. For an issue
split into several ADRs, every pull request but the last says `Refs #<issue>` and not `Closes`.

## Labels

| **Label**                      | **Meaning**                                                                                  |
|--------------------------------|----------------------------------------------------------------------------------------------|
| `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix` | The triage state of an issue                              |
| `component::…`, `flow::…`, `external::…`, `actor::…` | The model element an issue concerns, derived from the model and synced by the build |
| `discipline::<name>`           | The discipline an issue or element concerns; its experts are consulted                       |
| `wayfinder:map`, `wayfinder:research`, `wayfinder:prototype`, `wayfinder:grilling`, `wayfinder:task` | A map of open questions, and its tickets |
| `aia:on-issue`                 | The grilling happens in the comments of this issue                                           |
| `aia:after-handoff`            | An open question that may stay open past hand-off (lead architect only)                      |
| `eng-spec`                     | An engineering spec issue, published by the build                                            |
| `aia:challenge`                | An issue in which an engineer challenges an engineering spec                                 |
| `aia:challenged`               | An engineering spec issue while an open challenge names it, set when the challenge changes   |

## Files and folders of an instance

`src/` holds what you write, `drafted/` what the skills draft from decisions and you may correct, and `generated/`
what only the build writes (ADR-106).

| **Path**             | **Holds**                                                                          | **Made by**                                                                  | **When**                                                         |
|----------------------|------------------------------------------------------------------------------------|------------------------------------------------------------------------------|------------------------------------------------------------------|
| `aia.json`           | the instance config                                                                | `/aia:bootstrap`, then people                                                | at set-up, then at each reconfiguration, upgrade or version bump |
| `src/architecture/`  | narrative, one file per Arc42 section, with `assets/` for hand-drawn illustrations | `/aia:bootstrap` with the Arc42 prompts as comments, then people             | at set-up, then with each decision or fix                        |
| `src/brand/`         | colours, fonts, logos and icons                                                    | `/aia:bootstrap`, then people                                                | at set-up, then by pull request                                  |
| `src/deferrals.yml`  | deferred findings, each with a follow-up issue and a reason                        | people, approved by the lead architect                                       | when an error is deferred                                        |
| `drafted/adr/`       | ADRs, `NNNN-<slug>.md`                                                             | people, from drafts by `/aia:start`                                          | one per decision                                                 |
| `drafted/model/`     | model fragments, one JSON file per node, relationship or flow                      | `/aia:bootstrap` the header, then people from drafts by `/aia:start`         | at set-up, then with each decision or fix                        |
| `drafted/views/`     | selections of the model for extra diagrams                                         | people, from drafts by `/aia:start`                                          | with each decision or fix                                        |
| `drafted/contracts/` | Contract Proposals, `<provider-id>/<name>.openapi.yaml` or `.asyncapi.yaml`        | people, from drafts by `/aia:start`                                          | with each decision that adds or changes a boundary relationship  |
| `drafted/specs/`     | engineering spec sources: `components/<id>.md` and `flows/<id>.md`                 | people; `/aia:start` creates the placeholder, `/aia:handoff` adds the owners | with each decision, and at hand-off                              |
| `generated/`         | the generated outputs, including `calm/architecture.json`                          | the build only                                                               | after every merge to `main` other than a build pull request      |
| `.aia/agents/`       | the agents' instructions for issues, labels and the domain                         | `/aia:bootstrap`                                                             | at set-up and upgrade                                            |
| `build/grilling/`    | grilling notes, one file per issue; ignored by git                                 | `/aia:discover`                                                              | while grilling locally                                           |
| `build/preview/`     | the local preview; ignored by git                                                  | `/aia:preview`                                                               | on request                                                       |
| `build/`             | other local files of the skills; ignored by git                                    | skills                                                                       | when a skill runs                                                |

On GitHub, an instance also holds:

| **On GitHub**                                       | **Made by**                                                       | **When**                                                                          |
|-----------------------------------------------------|-------------------------------------------------------------------|-----------------------------------------------------------------------------------|
| Root map and tickets, issues labelled `wayfinder:*` | the lead architect with `/aia:discover`; anyone may open an issue | throughout Discovery                                                              |
| Resolution comment on a ticket                      | `/aia:discover`                                                   | when its grilling reaches a shared understanding                                  |
| `eng-spec` issue                                    | the build                                                         | after a hand-off's build pull request merges, then with each change to its source |
| Release `vX.Y.Z`                                    | the build                                                         | after each build pull request merges                                              |

You write the sources; the build writes only `generated/`. See [What is made, by whom, and where](concepts.md#what-is-made-by-whom-and-where)
for every artefact of each phase.

## The instance config

`aia.json` at the instance's root holds:

| **Key**                      | **Meaning**                                                                                                                     | **Default**                |
|------------------------------|---------------------------------------------------------------------------------------------------------------------------------|----------------------------|
| `version`                    | the architecture version's major.minor                                                                                          | set by the lead architect  |
| `methodology`                | the pinned methodology release                                                                                                  | the latest at set-up       |
| `brand`                      | the brand folder, relative to the repository root; the renderer reads its `brand.json`                                          | `src/brand`                |
| `roles.lead_architect`       | the lead architect's GitHub login                                                                                               | the person who set up      |
| `roles.disciplines`          | each discipline mapped to its experts, by login or by name                                                                      | none                       |
| `runtime_defaults`           | default runtime contacts (Ops team, Ops head and hotline) for components                                                        | none                       |
| `build.auto_merge`           | whether the build's pull requests open with auto-merge                                                                          | on                         |
| `review.approvals`           | how approvals are managed: `notification`, `enforced` or `ignore` (see below)                                                   | `notification`             |
| `review.lead_self_approval`  | whether the lead architect's approval counts on decisions they claimed themselves                                               | on                         |
| `review.consulted_only`      | disciplines whose experts are consulted but never counted among the approvers                                                   | none                       |
| `labels.proposed_stale_days` | the age in days after which a proposed label is reported as stale                                                               | 5                          |
| `verify.ai_advice_in_ci`     | whether CI also runs `AIA-A001` AI advice; needs an API key as a repository secret; open gap: [Review ratings](#review-ratings) | off                        |
| `feedback.repository`        | where `/aia:feedback` files issues; `none` keeps the draft in `build/feedback-<slug>.md`                                        | the methodology repository |

The names `runtime_defaults` and `owners.runtime` keep the older term "runtime" for the runtime contacts; the keys do not
change (ADR-59).

## Spec sources

A spec source in `drafted/specs/` starts with front-matter naming the model element and, once handed off, its engineer and
runtime contacts:

```markdown
---
id: checkout
kind: component
handed_off: 2026-12-28
owners:
  engineering: dave
  runtime:
    ops_team: Payments Operations
    ops_head: Jane Example
    hotline: "+00 000 000 000"
---

## User stories
- **US-1** As a customer, I want to pay by card, so that I can complete my order.
  - *From:* #42
```

Below the front-matter, a spec source holds its user stories, its requirements with success criteria, its failure handling
and its notes. The key `engineering` names the engineer and `runtime` the runtime contacts.

## Findings and severities

`/aia:verify` reports findings with a stable code: `AIA-E…` for errors, `AIA-W…` for warnings and `AIA-A…` for advice. Some warnings can be deferred like errors, and a missing approval is a
warning that becomes an error when `review.approvals` is `enforced`.

| **`review.approvals`** | **Approvers are asked** | **A missing approval**            |
|------------------------|-------------------------|-----------------------------------|
| `notification`         | yes                     | a warning                         |
| `enforced`             | yes                     | an error of the `aia-verify` check |
| `ignore`               | no                      | not reported; verify says once that no approvals were sought |

`review.enforce` is deprecated: `true` reads as `enforced` and `false` as `notification`, and `/aia:bootstrap` rewrites
it (ADR-120).

| **Severity** | **Blocks a merge**                                         | **Can be deferred**                 |
|--------------|------------------------------------------------------------|-------------------------------------|
| Error        | yes, when the pull request introduces it                   | most can; the ones listed below cannot |
| Warning      | no                                                         | not needed                          |
| Advice       | no                                                         | not needed                          |

Errors that cannot be deferred include a model that fails validation, outputs edited by hand, a structural change without
an ADR, an internal node outside any component, and label names that are not unique. A deferral is an entry in
`src/deferrals.yml`:

```yaml
- finding: AIA-E021 checkout/R-3
  issue: 57
  reason: "Latency budget to be agreed with the payments team (see #57)."
```

Quote the reason: in YAML, ` #` starts a comment, so an unquoted reason that mentions an issue is cut short there. An
instance with no deferrals has an empty list, `[]`, in the file, or no file at all.

### Review ratings

The narrative reviewer rates each finding of `AIA-A002`; [Concepts](concepts.md#checking-consistency) explains the three
ratings. A rating is not a severity: every rated finding is advice and never blocks, and a rated "warning" is not a
verify warning.

| **Rating**     | **Order** | **In the text of a finding** |
|----------------|-----------|------------------------------|
| **Critical**   | first     | `Critical`                   |
| **Warning**    | second    | `Warning`                    |
| **Suggestion** | third     | `Suggestion`                 |

`/aia:verify` prints the rating in full, critical first, and `--no-ai` skips the review. `AIA-A001` and `AIA-A002` are
reported by the session that runs `/aia:verify`, so they are not in `build/verify.json`, have no fingerprint and cannot
be deferred.

**Open gap:** CI does not run the narrative review, even with `verify.ai_advice_in_ci` on, because that needs settings that
cannot be tested yet, such as the model and its endpoint, and how the reviewer and the style reach the run. Until it is
closed, a pull request reviewer runs `/aia:verify` on the branch of a pull request that changes narrative. It is tracked
in [issue 79](https://github.com/MrMatAP/ai-assisted-architecture/issues/79).

## Where to read more

The methodology's decision records are in [`docs/adr/`](../adr/) and the exact behaviour of each skill in
[`docs/skills/`](../skills/). The [glossary](../../GLOSSARY.md) defines every term.

Back to [Concepts](concepts.md), or to the page for your role: [Lead architect](lead-architect.md),
[All participants](all-participants.md), [Expert](expert.md) or [Engineer](engineer.md).
