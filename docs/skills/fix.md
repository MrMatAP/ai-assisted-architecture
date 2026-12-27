# `/aia:fix`

## Purpose and who uses it

Starts a small fix that changes nothing structural, such as a description, a label or metadata, without an issue or an
ADR. Used by any participant.

## Preconditions

Any branch: it creates `aia/fix-<slug>` from the latest `main`.

## Reads

The sources the participant wants to change.

## Writes

The branch, and the changes the participant accepts.

## Asks

A short description, which becomes the slug and the pull request title `Fix: <description>`.

## Refuses or stops when

`aia verify` finds a structural change: it tells the participant to open an issue and go through the full workflow.

## Runs

`git fetch`, `git switch -c`, `aia verify`.

## Leaves behind

The fix branch; `/aia:merge` raises its pull request, closing no issue.
