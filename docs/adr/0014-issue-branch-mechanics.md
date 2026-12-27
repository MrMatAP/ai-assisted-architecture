---
id: ADR-14
date: 2026-12-27
issue: 14
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# Skills name the branches, branches take main by merge, and main takes branches by squash

Participants should never have to remember a branch name or a git strategy, and several of them may work on one
branch. Every kind of change therefore has a skill that creates its branch under a fixed name, from which the tooling
reads what the branch is for. Branches take the latest `main` by merge, never by rebase, so nobody force-pushes; pull
requests reach `main` as one squash commit each, so every decision is one commit.

## Branch names

| Branch                         | Created by          | Purpose                                                   |
|--------------------------------|---------------------|-----------------------------------------------------------|
| `aia/<issue>-<slug>`           | `aia-start`         | a decision                                                |
| `aia/<issue>.<n>-<slug>`       | `aia-start`         | one part of an issue split into several ADRs (ADR-23)     |
| `aia/handoff-<first-id>`       | `aia-handoff`       | a hand-off (ADR-12)                                       |
| `aia/version-<major>.<minor>`  | `aia-version-bump`  | a change of the architecture version's major.minor        |
| `aia/bootstrap`                | `aia-bootstrap`     | setting up or reconfiguring the instance (ADR-23)         |
| `integration/<timestamp>`      | `aia-build`         | regenerated outputs                                       |
| `aia/fix-<slug>`               | `aia-fix`           | a small fix without an issue                              |

- `aia-version-bump` asks whether the bump is major or minor, creates its branch from the latest `main`, changes
  `version` in `aia.json` and opens the pull request in one step. It warns when the person running it is not the lead
  architect; entitlements are managed outside the methodology.
- `aia-fix` asks for a short description and creates its branch from the latest `main`; `aia-merge` raises the pull
  request titled `Fix: <description>`, closing no issue. A structural change found by `aia-verify` sends the fix back
  through the full workflow.

## Merging

- `aia-catchup` and `aia-merge` merge the latest `main` into the branch and never rebase, so branches are never
  force-pushed and several contributors can push to the same branch.
- Pull requests into `main` are squash-merged. `aia-merge` sets the title and body so that the squash commit reads:

  ```
  ADR-42: Authorise card payments before accepting an order

  Closes #42
  Co-authored-by: Carol <carol@users.noreply.github.com>
  ```

  with one `Co-authored-by` trailer per contributor with a login; contributors without GitHub are credited in the ADR
  only. For an issue split into several ADRs, every pull request but the last carries `Refs #42`.

## Cleanup

Head branches are deleted automatically when their pull request merges. `aia-start` prunes local branches whose remote
is gone and whose pull request has merged, asking GitHub rather than git, which does not recognise squash merges. A
local branch with commits that are not pushed is reported, never deleted.

## Repository settings

`aia-bootstrap` prints these as a checklist, marked "by convention" where the plan does not support them:

- a ruleset on `main`: changes through pull requests only, the `aia-verify` check required with the branch up to date,
  no force pushes, no deletion;
- squash merging only, auto-merge allowed (for `build.auto_merge`), head branches deleted automatically;
- GitHub Actions allowed to create pull requests.

Required approvals are not set by the methodology. Outputs under `docs/architecture/` edited by hand on any branch
other than `integration/*` are a non-deferrable `aia-verify` error (ADR-7).

## Considered Options

- **Rebasing branches onto `main`**: needs force pushes, which break branches shared by several contributors and
  detach review comments.
- **Merge commits into `main`**: a decision would spread over many commits.
- **Branch names typed by participants**: easy to get wrong; the tooling depends on them.
