---
id: ADR-119
date: 2027-01-01
issue: 119
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# Disagreements between disciplines are settled on the issue, by the lead architect, and recorded

No ADR said how a disagreement between disciplines was raised, recorded or settled. `/aia:start` counted any reply on
a resolution as a confirmation, objections included. This amends ADR-11 (the resolution template), ADR-71 (the lead
architect settles) and ADR-120 (objections under each level of `review.approvals`) by prose, and does not supersede
them (ADR-4).

## Decisions

1. **Settled on the issue.** A disagreement is settled before the resolution, never argued in the pull request. An
   objection in review to the substance of the decision sends the ticket back to Discovery. One that the pull request
   does not match the resolution is an ordinary review comment.
2. **An objection is a reply that starts with `**Objection**`** and gives the reason.
   - It counts only from the people concerned: the approvers and experts concerned (ADR-9), the engineer after
     hand-off included, and the lead architect. Objections from others are listed as information.
   - A 👎 alone gets a request for an `**Objection**` reply.
   - A reply without the phrase still confirms.
3. **Disputes in the grilling.** When experts concerned still differ after a further round, `/aia:discover` marks the
   question *disputed*, records each position and its reason, and mentions the lead architect. No resolution is posted
   until they decide.
4. **The lead architect settles it**, as ADR-71's fallback for every role, even when they hold one of the positions;
   the record then says they were a party.
5. **`### Dissent`** is an optional section of the resolution comment.
   - Each entry names who held the position and their discipline, the position, its reason and the lead architect's
     decision.
   - `/aia:start` carries each entry into the ADR's *Considered Options*, credited, and names the dissenters in the
     front-matter (`dissent`). A missing approval of theirs then says that their dissent is recorded.
6. **An objection applies to the resolution it answers.** A revised resolution starts over, which is also how an
   objection is withdrawn.
7. **An unsettled objection**, one that no Dissent entry records, by `review.approvals`:
   - `enforced`: `/aia:start` refuses.
   - `notification`: `/aia:start` stops, shows each objection and goes on only when the participant confirms, and
     `/aia:merge` lists them in the pull request under *Unsettled objections*.
   - `ignore`: `/aia:start` lists them once.

   The lead architect's approval covers a recorded dissent (ADR-71).

## Considered Options

- **Leaving it to the people involved:** disagreement between disciplines is normal in architecture, and an
  unrecorded one returns later with nobody knowing it was decided.
- **The claimant settles it:** the claimant leads the grilling and may hold one of the positions.
- **Refusing on an objection under every level:** under `notification` the participant may knowingly go on, with the
  objection visible in the pull request. Under `ignore`, refusing would bring approvals back by another route.

## Consequences

- `aia resolution` parses `### Dissent`, and `aia objections` reads the objections to the latest resolution.
- `aia pr-body --objections` lists the unsettled ones.
- The user guide's *When disciplines disagree* states the mechanism.
