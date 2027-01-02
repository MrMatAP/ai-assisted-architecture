# `/aia:start`

## Purpose and who uses it

Turns a resolved issue into a decision branch and drafts the decision with AI help. Used by any participant.

## Preconditions

- An issue with a resolution comment and no linked pull request (ADR-11).
- Any branch: it updates the local `main` and creates `aia/<issue>-<slug>` from it, or `aia/<issue>.<n>-<slug>` for one
  part of an issue split into several ADRs.

## Reads

- The issue and its resolution comment.
- The confirmations of the approvers and experts concerned.
- The model, ADRs, spec sources, narrative and views.
- `aia.json`.
- GitHub's record of merged pull requests, for clean-up.

## Writes

- `drafted/adr/NNNN-<slug>.md`, drafted from the resolution, with front-matter `id`, `date`, `issue`, `author`,
  `claimed_by` and the contributors from the resolution.
- Proposed changes to model fragments, spec sources (ADR-6), Arc42 narrative (ADR-13) and views. For a relationship
  at a component's boundary it follows what the resolution settled about its contract, and otherwise proposes the
  protocol and format for the participant to confirm (ADR-165). It drafts a Contract Proposal in OpenAPI, AsyncAPI or
  prose in `drafted/contracts/<provider-id>/`, which `metadata.specification` names (ADR-161). For an external end that
  publishes its contract, it records the URL as `metadata.realization` and drafts nothing. The narrative is
  drafted by the narrative writer. The narrative reviewer reviews each draft before the participant sees it; the writer
  fixes the critical findings and the rest are shown next to the draft (ADR-67). Both are given the narrative style
  (ADR-100).
- It deletes local branches whose remote is gone and whose pull request has merged.

## Asks

To accept, edit or skip each drafted part, in numbered rounds, before writing it. Narrative is one round per file, shown
with the reviewer's remaining findings. It also asks for the split number when an
issue is split into several ADRs.

The narrative writer's brief also names the narrative-led Arc42 sections that are still empty, to be drafted only
when the decision supplies their content (ADR-106).

## Refuses or stops when

- The checkout is behind `origin/main`, or is neither `main` nor a branch of the issue: it offers to switch or
  fast-forward before any check runs, and changes nothing without confirmation (#146).
- The issue has no resolution comment.
- A pull request is already linked.
- A local branch for the issue exists; it offers to switch to it.
- A person concerned has an `**Objection**` to the latest resolution that no **Dissent** entry records, and approvals
  are enforced (ADR-119). With `notification` it stops, shows each objection and goes on only when the participant
  confirms; with `ignore` it lists them.

It warns about missing confirmations, without requiring them. A local branch with unpushed commits is reported, never
deleted.

## Runs

`git fetch`, `git switch -c`, `gh issue view`, `gh pr list`; `aia assemble` and `aia verify` on the draft.

## Leaves behind

The branch with uncommitted or committed drafts, and a verify report. Next steps are `/aia:preview`, `/aia:catchup` and
`/aia:merge`.
