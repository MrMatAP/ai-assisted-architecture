# `/aia:verify`

## Purpose and who uses it

Checks the architecture for consistency (ADR-7). Used by any participant; also run by `/aia:catchup`, `/aia:merge`,
`/aia:start` and `/aia:handoff`. The same check runs in CI as `aia-verify` on every change to a pull request, and
again on every approval or withdrawal, without AI advice (ADR-93).

## Preconditions

Any branch. It needs no network except to merge the latest `main`, which it fetches.

## Reads

The branch merged with the latest `main` in a scratch worktree, `main` itself for comparison, `src/deferrals.yml`,
`aia.json`, the pins of the plugin and the tooling.

With the pull request's GitHub data it also compares the lead architect with `main`'s: a handover needs the approval of the outgoing or the incoming lead architect, both when review is enforced (AIA-W008, ADR-72). Approvals are the latest statement per person: an approving review, or a pull request comment starting with `**Approved**`, withdrawn by `**Withdrawn**`, a requested change or a dismissal (ADR-74). A hand-edited engineering spec issue with no open challenge is a warning (AIA-W009, ADR-76) on pull requests that touch its element. Approval comments from people on no roster, and who are not an engineer or the lead architect, are listed as information with the reason. A hand-off, an added or changed deferral, and a version change need the lead architect's explicit approval (AIA-W011, ADR-120), and a claimant's approval of their own decision is listed as a self-approval (ADR-9). When approvals are enforced, an approval given before the last commit that changed its ADR, or a model fragment the ADR names, no longer counts and is listed to be given again; and a notice says when the rules for `main` do not require the `aia-verify` check (ADR-120). Only narrative-led Arc42 sections (§1, §2, §4, §8, §10 and §11) need narrative: one still empty on `main` is reported as one information line ("Not yet written: …"), and AIA-W004 warns only when the branch itself empties a narrative or when verify runs without a base (ADR-106). With a pull request, an information line says when its branch is behind its base, which GitHub refuses to merge, and to run `/aia:catchup` (#150). Its JSON output lists under `asking` the people whose approval is still missing and the consulted experts, whom `aia ask` requests reviews from in CI; consulted experts are listed as information, never counted.

## Writes

`build/verify.json` and a Markdown report in `build/`; nothing in the repository's sources.

## Asks

Nothing by default. For each introduced error, it offers to fix it or to draft a deferral entry, its reason quoted,
with its follow-up issue. It changes a file only when the participant accepts.

## Refuses or stops when

It never refuses. It warns when the plugin, the tooling and `aia.json` disagree on the methodology release.

## Runs

`aia assemble`, then `aia verify`, by default with AI advice from the participant's session; `--no-ai` skips the advice.
With a GitHub token it runs the same GitHub-backed checks as CI, with the branch's pull request when one exists. Without
one, the tickets of the changed ADRs count as the ones the change closes, except for a part of a split issue other than
the last. Every report says whether the GitHub checks ran, against which repository and pull request, or why not, and
lists the engineer and runtime contacts of each handed-off element the change touches, as information (ADR-9, #95).
It warns about each boundary relationship the change introduces or changes without a protocol or a specification
reference (AIA-W010, ADR-98), which hand-off will require. A specification reference must be the path of a Contract
Proposal under `drafted/contracts/` that exists, and a `metadata.realization` an `https://` URL (AIA-E018, ADR-161); a
proposal that does not parse as YAML, whose top-level `openapi` or `asyncapi` key does not match its file name, or a
prose `.md` proposal that is empty, is a warning (AIA-W013). Hand-off readiness criterion 5 needs the specification to
resolve; a relationship with an external end may carry a realization instead, and AIA-W010 accepts that too (ADR-165).
The advice includes a review of the narrative files the branch changes by the narrative reviewer, whoever wrote them,
reported as AIA-A002 with each finding's review rating (ADR-68), against the narrative style it is given (ADR-100).
CI does not run this review, which is an open gap
([issue 79](https://github.com/MrMatAP/ai-assisted-architecture/issues/79)).

## Leaves behind

Findings as errors, warnings and advice, with each error marked as introduced or already on `main` and deferrable or
not.
