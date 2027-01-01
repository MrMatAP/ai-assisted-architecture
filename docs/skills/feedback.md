# `/aia:feedback`

## Purpose and who uses it

Files a question or proposal about the methodology, met while working in an instance, without disclosing the instance
(ADR-25). Used by any participant.

## Preconditions

Any branch; it changes no files in the repository.

## Reads

- The participant's description of the question.
- The methodology's ADRs, skill specifications and finding codes, to name the part concerned.
- For the leak check: the model, labels, roster in `aia.json`, ADR titles, and the repository's name.
- `feedback.repository` in `aia.json`.
- Existing issues in the target repository, to find duplicates.

## Writes

- The methodology issue in `feedback.repository`, or the draft in `build/feedback-<slug>.md` when it is `none` or the
  participant hands it to the lead architect.
- A comment "Methodology issue: <url>" on the instance issue that gave rise to it, if any, listing approved matches.

## Asks

- What the question is and which instance issue, if any, it came from.
- To accept the generic draft, which uses an invented example in place of the instance's own.
- For each leak-check match: rewrite or approve.
- To confirm filing under their own login, or to hand the draft to the lead architect.
- Whether a duplicate it found already covers the question; then it offers to comment there instead.

## Refuses or stops when

- `feedback.repository` is `none`: it writes the draft only.
- A leak-check match is neither rewritten nor explicitly approved. It files only in a step of its own, after the
  check of the final draft ended clean or with every match approved (#104).
- The participant does not confirm the final draft.

## Runs

`aia leak-check`, `gh issue list` and `gh issue create` against `feedback.repository`, `gh issue comment` in the
instance.

## Leaves behind

The filed issue and its link, recorded only on the instance side.
