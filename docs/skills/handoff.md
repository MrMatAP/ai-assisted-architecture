# `/aia:handoff`

## Purpose and who uses it

Opens a hand-off pull request for one or more components and flows (ADR-12). Usually run by the lead architect, or by an
element's approver.

## Preconditions

Any branch: it creates `aia/handoff-<first-id>` from the latest `main`.

## Reads

The model, the spec sources, open issues with the elements' labels, `docs/deferrals.yml`, the `aia.json` roster and
runtime defaults.

## Writes

In each spec source's front-matter: `owners` (the engineer, the runtime contacts, possibly from the defaults) and
`handed_off: <date>`.

## Asks

- Which elements to hand off. For a flow it offers the internal components it touches that are not handed off yet.
- Each element's owners. It suggests the experts on the roster for the element's disciplines, and accepts a team or a
  login it does not know with a warning.

## Refuses or stops when

The readiness check fails; it shows which criteria fail and for which element, commits the spec edits on the branch
without pushing them, and tells the participant to fix the criteria and run it again, which resumes on that branch
(ADR-98).

## Runs

`git fetch`, `git switch -c`, `aia verify` in readiness mode, then the steps of `/aia:merge` with the title
`Hand off: <ids>`.

## Leaves behind

The hand-off pull request. After it merges, the build publishes each element's `eng-spec` issue.
