---
id: ADR-10
date: 2026-12-27
issue: 10
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# Components are model structure, and labels follow the model's names

Labels must group issues by component and flow from the first day of Discovery, yet the model must remain the master
of which components and flows exist. A component is therefore a CALM `system` node with `composed-of` relationships to
the nodes it consists of, not a tag, and flow participation follows from a flow's transitions. Only `discipline::`
labels are stored in `metadata.labels`; every other label is derived from the model and synced by `aia-build`. Labels
may run ahead of the model as *proposed* labels, which the build adopts once a decision introduces the element.

## Taxonomy

| Prefix         | Scope                                                   | Source                       |
|----------------|---------------------------------------------------------|------------------------------|
| `component::`  | a `system` node and everything it is `composed-of`      | derived                      |
| `flow::`       | a CALM flow and the elements its transitions touch      | derived                      |
| `external::`   | an external system, belonging to no component           | derived                      |
| `actor::`      | an actor, belonging to no component                     | derived                      |
| `discipline::` | a discipline on the roster in `aia.json`                | stored in `metadata.labels`  |

Every internal node belongs to exactly one component.

## Naming and lifecycle

- A label is the slug of its element's *name*, with the description `id: <unique-id> · <name>`. The tooling finds a
  label by the id in its description, never by its name. When a decision renames an element, the build renames the
  label and its issues stay attached; the unique id never changes (ADR-3).
- **Proposed:** any participant may create a `component::`, `flow::`, `external::` or `actor::` label before the
  element exists, coloured as proposed and described "Proposed, not yet in the model".
- **Adopted:** when a decision introduces an element whose slug matches a proposed label, the build writes the id into
  the description and gives it its prefix colour. `aia-verify` flags proposed labels on a decision's issue that no
  element named in its ADR matches; the claimant renames the label to match, or retires it.
- **Retired:** a label whose element is removed, or whose idea is dropped, is coloured grey and described
  "Retired by ADR-n", and is never deleted, because closed issues still carry it.
- **Stale:** `aia-verify` reports proposed labels older than `labels.proposed_stale_days` in `aia.json` (default 5)
  as advisory findings.
- `aia-verify` checks that label names are unique and fit GitHub's 50-character limit.
- Colours come from `brand.json`, one per prefix plus proposed and retired, with neutral defaults.

## Labels on issues

- Open issues are labelled by hand during grilling, with existing or proposed labels.
- After a decision merges, the build adds to its issue the labels of every element its ADR introduces, changes,
  removes or concerns.
- Issues closed without an ADR (rejected, won't fix, small fixes) need no component or flow label.
- What remains open for a component or flow is answered by GitHub itself: an issue filter on its label, or a GitHub
  Project grouped by label. The build generates no status page, so it stays deterministic.

## Considered Options

- **Components as labels on nodes**: membership would be a tag that can drift from the structure.
- **Labels named after unique ids**: stable, but labels would diverge from the names used everywhere else.
- **Labels only once the element exists**: issues could not be grouped by flow during Discovery.
- **A generated status page per flow**: would make the build depend on live issue data.
