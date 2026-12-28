---
id: ADR-76
date: 2026-12-28
issue: 76
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# Engineers challenge a spec, and nobody approves it

An engineer who finds a handed-off engineering spec unclear, contradictory or wrong has only comments on the spec
issue, and nothing records that it was challenged. The issue body belongs to the methodology: a hidden hash lets the
build see an edit and restore it, but not whether the edit was a challenge. An implementation that deviates from the
spec is an implicit challenge of the architecture, and if it is not made formally the result is at risk. A spec needs
no approval: assigning it and the right to challenge make its acceptance implicit. This amends ADR-6, ADR-9 and ADR-12.

## Decisions

1. **A challenge** is a regular issue labelled `aia:challenge`, with a line `Challenges: #<spec issue>` in its body
   that the issue form provides; it may name several spec issues. It goes through Discovery like any issue.
2. **`aia:challenged`** is set and removed by the build alone: it is on a spec issue while a linked challenge is open,
   and can lag until the next merge.
3. **An edit without a challenge.** When the hash shows a hand edit, the build restores the body, as before, and its
   comment says whether an open linked challenge exists. A challenge closed earlier does not excuse a later edit.
4. **Verify.** `/aia:verify`, with `--github`, fetches the `eng-spec` issues and reports an unrestored edit without an
   open linked challenge as a warning, never an error, on pull requests that touch the element.
5. **Closing a challenge** records nothing extra: its resolution comment is the record, an ADR follows if the
   architecture changes, and a rejected challenge is closed with a reason.
6. **Existing instances.** `/aia:bootstrap upgrade` creates `aia:challenge` and `aia:challenged` and updates the issue
   form.
7. **Approval.** Nobody approves a spec issue. The lead architect's approval of the hand-off pull request (ADR-12) and
   the engineer's approval of later decisions (ADR-9) stay.
8. **Project Manager.** The glossary names a Project Manager, who gets the specs implemented and monitors progress,
   as a role outside the methodology's workflow.

## Considered Options

- **Approving a spec issue**: a step with no content, since the engineer already receives and can challenge it.
- **A label for any comment on a spec**: comments are the place to discuss, and are never edits.
- **A verify error for an edit**: the build restores it, so there is nothing left to block.
- **Setting the label on issue events**: more machinery for a label that may lag.

## Consequences

- `sync`, `github-data` and `github-checks` change, with tests; the bootstrap labels and issue form gain the new
  entries.
- The glossary gains "Challenge" and "Project Manager".
- The Engineer page of the user guide describes a challenge.
