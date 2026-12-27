---
id: ADR-12
date: 2026-12-27
issue: 12
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# Hand-off is a reviewed pull request gated by deterministic readiness criteria

Handing a component or flow to engineering must be deliberate and recorded, yet "stable enough" is a judgement. The
methodology splits the two: a deterministic readiness check decides whether an element *can* be handed off, and the
approvers of a hand-off pull request decide whether it *should* be now. `/aia:handoff` opens that pull request; the lead
architect's approval is the declaration, and the build publishes the `eng-spec` issue after the merge. This amends
ADR-6, in which `/aia:handoff` published the issue directly, and ADR-7, whose readiness check it defines.

## Readiness criteria

An element is ready when, on the hand-off pull request, all of these hold as errors:

1. Its spec source has at least one user story and at least one requirement, and every requirement has a success
   criterion.
2. Every flow requirement that falls to it is satisfied; for a flow, every one of its requirements is.
3. No open issue carries its label, except issues the lead architect has labelled `aia:after-handoff`: questions that
   can be settled during engineering.
4. No entry in `docs/deferrals.yml` concerns it.
5. Every interface at its boundary has a protocol and a specification reference in the model.
6. Its engineering owner is a known login; a component has all three runtime owner fields, possibly from the defaults.
7. For a flow: every internal component it touches is handed off already or in the same pull request. External systems
   and actors do not count.

## The hand-off pull request

- `/aia:handoff` creates it for one or more elements, for example a flow with its components. It fills in `owners` and
  sets `handed_off: <date>` in each spec source's front-matter, and runs the readiness check.
- The lead architect's approval declares the hand-off; the elements' approvers review it like any other change.
- After the merge, the build publishes each `eng-spec` issue (ADR-6) and keeps it in step from then on.

## After hand-off

- A handed-off element changes through a normal decision, approved by its engineering owner (ADR-9); the build updates
  its issue.
- A decision that removes a handed-off element also closes its `eng-spec` issue, with a comment "Removed by ADR-n".
  There is no way back to "not handed off" short of removal.

## The end of the root map

The root map reaches its destination when every internal component and flow is handed off or removed and no ticket on
it is open; the lead architect then closes it. Later decisions continue as stand-alone issues, or on a new map for a
larger change.

## Considered Options

- **Publishing directly from `/aia:handoff` on `main`**: an unreviewed publication from a local session.
- **Readiness as an AI judgement**: not reproducible; the judgement belongs to the approvers.
- **Flows ready independently of their components**: engineers would receive end-to-end requirements for components
  nobody owns yet.
