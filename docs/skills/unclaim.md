# `/aia:unclaim`

## Purpose and who uses it

Releases a claim on a ticket: it unassigns the issue and says so in one comment (ADR-73). Used by the assignee, or by
the lead architect on any ticket.

## Preconditions

An open issue with an assignee, in the repository of the instance.

## Reads

The issue, its assignees, the open pull requests, `aia.json` for the lead architect, and the local branches named
`aia/<issue>-*`.

## Writes

The issue's assignees, and one comment: who released it, who had claimed it, and the reason when given. It touches no
label, and nothing under `build/`: the previous claimant's `build/grilling/<issue>.md` is theirs.

## Asks

For an optional reason, which goes into the comment. It acts only after the participant confirms.

## Refuses or stops when

- The issue is closed: a contribution already made cannot be unclaimed.
- The issue has no assignee.
- An open pull request closes the issue. It names the pull request and suggests closing it first.
- The caller is neither the assignee nor the lead architect.

It warns about a local `aia/<issue>-*` branch with unpushed commits, and never deletes a branch.

## Runs

`aia unclaim <issue>`, which uses `gh issue view`, `gh pr list`, `gh issue edit` and `gh issue comment`.

## Leaves behind

An unassigned issue, which `/aia:discover` can claim for the next participant, and a comment that records the release.
