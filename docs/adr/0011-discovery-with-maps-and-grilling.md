---
id: ADR-11
date: 2026-12-27
issue: 11
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# Discovery grills locally by default, and on the issue only when asked

Discovery uses wayfinder maps and grilling issues, adapted to the methodology. A question is grilled in the claimant's
own Claude Code session by default, and only its resolution is posted on the issue. When the claimant asks for it on a
given issue, the grilling rounds are posted as comments instead, the people concerned are mentioned, and experts
without GitHub take part through a facilitator whose statement of who answered is honoured. Every resolution follows
one template, so that a decision can be drafted from it. This amends ADR-4 (contributors without a login) and ADR-9
(roster entries without a login, approvals on someone's behalf).

## Adaptations of wayfinder

- Tickets carry the instance's taxonomy labels (`component::`, `flow::`, `external::`, `actor::`, `discipline::`,
  ADR-10) besides `wayfinder:*`, never triage labels.
- A ticket is *resolved* by its resolution comment, which adds its line to the map, and *closed* when the decision's
  pull request merges. `/aia:start` treats an open issue with a resolution comment and no linked pull request as
  resolved.

## Maps and issues

- One root map per instance, "Map: <system> architecture", charted by the lead architect, with the destination "every
  component and flow ready for hand-off". A component or flow gets a sub-map, a child of the root map labelled
  `wayfinder:map`, only when the lead architect decides its questions no longer fit on the root.
- Issues not opened from a map start with `needs-triage`. The lead architect, or an expert for its discipline, attaches
  the issue to a map, keeps it on its own, or closes it as `wontfix`.
- `/aia:bootstrap` installs issue forms with dropdowns for discipline and for the existing component and flow labels,
  so participants who do not use Claude Code are asked the discipline question too.

## Grilling on the issue

- When the claimant asks for it, the issue gets the label `aia:on-issue`; each round of numbered questions with
  recommendations is posted as a comment, and the claimant's session reads the replies before the next round.
- On `aia:on-issue` issues only, the `aia-notify` workflow posts one comment when a taxonomy label is added, mentioning
  the approvers and experts newly concerned, worked out from `aia.json` and the model. Experts without a login are
  listed by name; the claimant arranges a facilitator.

## Experts without GitHub

- A roster entry is a login or a name: `"compliance": ["bob", { "name": "Jane Example" }]`. The facilitator is not
  recorded, because it may change.
- A facilitator relays a round, for example by email, and posts the replies as a comment that starts with a statement
  of who answered:

  ```markdown
  **On behalf of:** Jane Example (compliance), by email on 2026-12-28
  ```

  The answer counts as that person's; the facilitator's login is noted. `/aia:verify` warns when the name is not on
  the roster.
- Contributors may be structured: `contributors: [dave, { name: Jane Example, via: carol }]`, in ADR front-matter and in
  the resolution comment alike.
- An approving review whose body starts with `**On behalf of:** <name>` counts as that expert's approval when the name
  matches a roster entry without a login. A single review never counts for both the facilitator and the person
  represented.

## The resolution comment

```markdown
## Resolution
### Decision         numbered points, each with its rationale in a sentence
### Elements         introduces / changes / removes / concerns: ids, or proposed labels
### User stories     when behaviour is added (ADR-6)
### Alternatives     considered and rejected, with the reason
### Follow-ups       new issues opened, with links
### Contributors     logins, and { name, via } for answers given on someone's behalf
```

The approvers and experts concerned confirm with a 👍 on the comment or a reply. `/aia:start` refuses an issue without
a resolution comment and warns about missing confirmations, without requiring them.

## Considered Options

- **Grilling always on the issue**: slows down the common case, in which only the claimant is concerned.
- **An instance-wide switch for grilling on issues**: whether others take part depends on the question, not the
  instance.
- **Recording each expert's facilitator in the roster**: facilitators change.
- **A map per flow by default**: progress per flow is already visible through labels.
