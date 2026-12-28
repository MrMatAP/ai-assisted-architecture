---
id: ADR-73
date: 2026-12-28
issue: 73
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# `/aia:unclaim` releases a claim on a ticket

`/aia:discover` claims a ticket by assigning the participant, and refuses a ticket someone else claimed. Nothing
releases a claim, so a ticket its claimant will not finish stays claimed. A skill that only unassigns is enough. This
amends ADR-11 and adds a skill to the catalogue of ADR-24.

## Decisions

1. **The skill.** `/aia:unclaim` unassigns an issue and posts one comment saying who released it, with an optional
   reason.
2. **Who may use it.** The assignee, or the lead architect on any ticket (ADR-71).
3. **It refuses** when the issue is closed, since a contribution already made cannot be unclaimed; when a pull request
   that closes the issue is open, naming it and suggesting to close it first; and when the caller is neither the
   assignee nor the lead architect.
4. **It leaves alone** `aia:on-issue`, the other labels and `build/grilling/<issue>.md`, which is local to the previous
   claimant.
5. **Unpushed work.** When a local `aia/<issue>-*` branch has unpushed commits, it warns and never deletes it, as
   `/aia:start` does.

## Considered Options

- **Reassigning in the skill**: who may claim is a different question, and out of scope.
- **Releasing a claim by hand in GitHub**: possible, but leaves no comment and no check for a pull request in review.
- **Clearing labels and the grilling file**: the next claimant may want them, and the file is not the releaser's to
  decide for others.

## Consequences

- The catalogue of ADR-24 lists the skill, and `docs/skills/unclaim.md` and `plugins/aia/skills/unclaim/` specify and
  implement it, with tests for the refusals.
- The Participant page of the user guide describes it.
