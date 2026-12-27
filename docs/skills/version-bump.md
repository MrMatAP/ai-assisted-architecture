# `/aia:version-bump`

## Purpose and who uses it

Changes the architecture version's major or minor in `aia.json`. Used by the lead architect.

## Preconditions

Any branch: it creates `aia/version-<major>.<minor>` from the latest `main`.

## Reads

`aia.json`, the latest release, the lead architect in `aia.json`.

## Writes

`version` in `aia.json`, a commit, and the pull request titled `Version <major>.<minor>` with a reason in its body.

## Asks

Major or minor, and the reason.

## Refuses or stops when

The new `version` would be lower than the latest release's major.minor. It warns, without refusing, when the person
running it is not the lead architect; entitlements are managed outside the methodology.

## Runs

`git fetch`, `git switch -c`, `git push`, `gh pr create`, `aia verify`.

## Leaves behind

The pull request. Micro is never set here: the build takes it from its run number (ADR-23).
