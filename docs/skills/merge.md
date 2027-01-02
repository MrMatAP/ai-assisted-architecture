# `/aia:merge`

## Purpose and who uses it

Raises the pull request for a branch, or updates it after review. Used by any participant on their branch.

## Preconditions

An `aia/*` branch other than `integration/*`, with commits ahead of `main`.

## Reads

The branch, the latest `main`, the ADR and its front-matter, the verify findings, the existing pull request if any.

## Writes

- A merge of `main` into the branch, conflicts as in `/aia:catchup`.
- The push of the branch.
- The pull request: title `ADR-n: <title>` (`Fix: <description>` for a fix, `Hand off: <ids>`, `Version <x.y>`), and a
  body with:
  - `Closes #n`, or `Refs #n` for every part but the last of a split issue
  - the gist of the ADR
  - the elements introduced, changed, removed or concerned
  - the deferrals added
  - the objections to the resolution that no **Dissent** entry records, under **Unsettled objections** (ADR-119)
  - one `Co-authored-by` trailer per contributor with a login, so the squash commit reads as ADR-14 shows

It tells the participant how a facilitator posts each approval wanted from someone without a GitHub login:
`**Approved**` and `**On behalf of:** <name> (<discipline>)` on the first two lines of a comment (#149).

## Asks

To confirm the title and body before the pull request is first opened; conflicts as in `/aia:catchup`.

## Refuses or stops when

- An introduced error is neither resolved nor deferred.
- The branch is `main` or `integration/*`.

Warnings and advice do not stop it. It never merges the pull request itself.

## Runs

`git fetch`, `git merge origin/main`, `git push`, `gh pr create` or `gh pr edit`; `aia assemble` and `aia verify`, with
the GitHub checks when a token is available, so the body counts what the CI check counts (#95).

## Leaves behind

An open or updated pull request, and its link. An approval or a withdrawal on it re-runs the `aia-verify` check by
itself (ADR-93); re-running it by hand, which needs "Actions: write", is the lead architect's fallback.
