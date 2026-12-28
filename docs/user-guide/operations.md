# Operations

This page is for the teams that run a component or flow. After reading it you know what the methodology records about you,
where that appears, and what it does not do. It assumes you have read [Concepts](concepts.md).

![Operations in the workflow, highlighted](assets/workflow-operations.svg)

The highlighted steps are the ones in which you are recorded or named: hand-off, the published spec and running what was
built.

## I want to know what is recorded about us

At hand-off, each component records who runs it: an **Ops team**, an **Ops head** and a **hotline**. You are recorded by
team and not by GitHub login, because segregation of duties may keep Operations off GitHub. A flow may leave Operations out.

The instance config holds defaults for the three fields. The hand-off readiness check requires all three for a
component, from the defaults or from the hand-off pull request.

## I want to know where we appear

1. The engineering spec of the component, in its generated part.
2. The generated documentation.
3. A note on every pull request that touches a handed-off element, naming its Ops team, Ops head and hotline. It is
   information and not a finding, and it blocks nothing.

## I want to know what the methodology expects of us

Operations is informational. You are not an approver: after hand-off the approver of an element is its engineer. The
methodology does not track whether Operations was consulted on a decision, and it does not notify you of changes.

## I want to see what we will run

1. Open the element's engineering spec issue. The instance's generated documentation links to it.
2. Read the requirements with their success criteria, the failure handling and the interfaces.

## I want the recorded team, head or hotline changed

The Ops team, Ops head and hotline are fields of the element's spec source, so a change to them is a change to a source.
Changes to sources reach `main` through a decision, in a pull request, like every other change; ask a participant with
GitHub access to raise it. The default values for all components are set by the lead architect in `aia.json`.

## Common pitfalls

- Assuming the methodology will tell you when something changes. It records you; it does not notify you.
- Out-of-date contact details: the hotline stays as recorded until a change to the spec source is merged.

## Related

[Reference](reference.md#spec-sources) shows the fields of the spec sources.

> **Learn more** [ADR-9](../adr/0009-roles-ownership-and-review.md) explains why Operations is recorded by team and not by
> login.
