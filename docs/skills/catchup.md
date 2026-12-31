# `/aia:catchup`

## Purpose and who uses it

Brings the latest `main` into a branch and shows what changed for it. Used by any participant on their branch.

## Preconditions

An `aia/*` branch other than `integration/*`; no uncommitted changes, or the participant agrees to commit them first.

## Reads

The branch, the latest `main`, the verify findings, the narrative style.

## Writes

A merge commit of `main` into the branch, with conflicts resolved only as confirmed.

## Asks

For each conflict, whether to accept the proposed resolution, change it, or give up.

## Refuses or stops when

- It is run on `main` or `integration/*`.
- The participant gives up on a conflict: it aborts the merge and leaves the branch as it was.

It never rebases, never resolves a conflict automatically, and never rewrites another participant's ADR.

## Runs

`git fetch`, `git merge origin/main`; `aia assemble` and `aia verify` on the result; the narrative reviewer on the
narrative files the merge changed, with the narrative style (ADR-100).

## Leaves behind

The merged branch, not pushed, a verify report of the discrepancies the merge introduced, and the narrative
reviewer's advice on the narrative the merge changed.
