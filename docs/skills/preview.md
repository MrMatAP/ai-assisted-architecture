# `/aia:preview`

## Purpose and who uses it

Renders the complete documentation as it stands on the current branch. Used by any participant, and by a facilitator
for participants who contribute only through issues (ADR-8).

## Preconditions

Any branch.

## Reads

All sources: `drafted/model/`, `drafted/adr/`, `drafted/specs/`, `src/architecture/`, `drafted/views/`, `src/brand/`, `aia.json`.

## Writes

`build/preview/`, which git ignores, laid out like `generated/`. The output is stamped `<major>.<minor>.dev0`
and marked PREVIEW.

## Asks

Nothing.

## Refuses or stops when

The model fails to assemble; it reports why.

## Runs

`aia assemble`, `aia render --out build/preview`.

## Leaves behind

The preview and a link to its `index.md`.
