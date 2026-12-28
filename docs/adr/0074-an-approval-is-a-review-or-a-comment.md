---
id: ADR-74
date: 2026-12-28
issue: 74
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# An approval is a pull request review or a comment

An approval is a pull request review (ADR-9), including a facilitator's on-behalf review (ADR-11). Not everyone can
submit a review, and a comment is the form a facilitator or an expert without review permission can always give. A
comment with a fixed phrase counts as well. This amends ADR-9 and ADR-11.

## Decisions

1. **The phrase.** An approval comment is a pull request comment whose first line starts with `**Approved**`,
   case-insensitive, with any text after it allowed. An on-behalf approval adds `**On behalf of:** <name>` on the next
   line, as reviews do.
2. **Withdrawing.** The latest statement per person wins, across reviews and comments. A later `**Withdrawn**`
   comment, or a `CHANGES_REQUESTED` or `DISMISSED` review, withdraws an approval; a later `**Approved**` comment or
   approving review gives it again.
3. **Who counts.** The author must be on the roster for the discipline, the engineer, or the lead architect; a
   facilitator may name a roster expert on behalf. Anyone else's comment is ignored.
4. **Reporting what is ignored.** `/aia:verify` lists each ignored approval, with its author and the reason, as an
   information line in its pull request comment. It is not a finding, so it never blocks and cannot be deferred.
5. **Edits and deletions.** A comment counts with its current text, so a deleted comment gives no approval. A new
   commit does not expire an approval, as with reviews.
6. **When it counts.** Comments count whether or not `review.enforce` is on; enforcement only decides whether a
   missing approval is an error or a warning.

## Considered Options

- **Reviews only**: leaves out people who cannot submit one.
- **A slash command**: an extra convention for little gain over a phrase.
- **A finding for an ignored approval**: it would nag people for a harmless comment.
- **Expiring approvals on a new commit**: reviews do not, and the instance can enforce that in GitHub's own settings.

## Consequences

- `github-data.mjs` reads pull request comments next to reviews, and `github-checks.mjs` evaluates the latest
  statement per person.
- The specifications and skills of `/aia:verify` and `/aia:merge` change.
- The Expert and Engineer pages of the user guide describe both forms.
