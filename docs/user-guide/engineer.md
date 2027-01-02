# Engineer

The specific tasks for engineers described here build on what applies to [all 
participants](all-participants.md). It is assumed you are familiar with the general [Concepts](concepts.md) of the methodology.

This page covers:

- how a spec reaches you, and how to read a component or flow spec
- turning a spec into a plan, and coordinating a flow
- questioning and challenging a spec
- changing what you build, and recording where a contract is realized
- involving Operations, and the runtime contacts
- what happens when the element is removed

![An engineer's steps in the workflow, highlighted](assets/workflow-engineer.svg)

The highlighted steps are the ones that concern you: raising questions, approving changes to what you build, and receiving and building from the spec.

## How a spec reaches you

You are named when the architecture of a component or flow is stable enough to implement, at hand-off. The hand-off pull
request records you, by GitHub login, as its engineer, and the lead architect's approval declares the hand-off. After
the merge the build publishes the engineering spec as a GitHub issue:

- It is labelled `eng-spec`, plus the labels of its component and flows.
- It is assigned to you.
- It links to the source file and the commit it was rendered from.

Nobody approves a spec issue: your assignment and your right to challenge it (see below) make its acceptance implicit.
Getting the specs implemented and monitoring progress is the task of a project manager, a role the methodology does not
describe further.

You may be named at hand-off only; nothing requires you to take part earlier. Participants rarely know their engineers
until the architecture is settled. If you are named early, you take part like any participant (see
[All participants](all-participants.md)), and as an [expert](expert.md) when you are on a discipline's roster; hand-off
only assigns the spec to you.

## I have received a spec

### A component spec

1. Read the user stories. Each states a need of a user the component must meet.
2. Read the requirements. Each has success criteria that show it is met; the success criteria are what you test against.
3. Look at the architecture excerpt. It shows the component in the building-block diagram, highlighted.
4. Read the flows the component takes part in. Your own steps are highlighted, and the flow requirements that fall to
   you are listed.
5. Read the interface descriptions and the contracts. Each boundary relationship has a protocol and a Contract
   Proposal, the architecture's draft of the contract, with its realization or *Not yet provided*.
6. Read the failure handling and notes.

### A flow spec

1. Read the end-to-end acceptance criteria.
2. Read the budgets, such as end-to-end latency, and the failure handling.
3. Read which component requirements satisfy each flow requirement.

A flow's engineer is responsible for its end-to-end
verification, and coordinates with the engineers who receive the specs of its components. It may be the same person.

## I want to turn a spec into a plan

The methodology does not track engineering tasks; this is guidance.

1. List the requirements of your spec, with their ids.
2. For each success criterion, write the test or check that would show it is met, and note the requirement id in it.
3. Order the work by the interfaces and flows other engineers depend on, and say so on the spec issue.
4. Keep the plan in your own repository, referencing the spec issue and the requirement ids.

## I want to coordinate a flow

1. Read the flow spec issue and the issues of its components, which it links.
2. Mention the engineers of the components on the flow's spec issue when an end-to-end budget or an interface needs
   agreeing, and keep the discussion there, so it stays with the spec.
3. Verify the flow end to end once the components are built, against its acceptance criteria.

## I have a question about the spec

1. Comment on the spec issue. Engineers discuss the spec there. Comments never change the spec.
2. If the answer changes what the architecture is, challenge the spec: open an issue with the challenge form of your
   instance. It carries the label `aia:challenge` and a line `Challenges: #<spec issue>`, and goes through Discovery.
   The spec issue is labelled `aia:challenged` as soon as the challenge opens, and the label goes when it closes. Open
   the challenge in the browser, where the form fills in the `Challenges:` line for you, or from the terminal with
   `aia challenge <spec issue> --title "<title>" --why "<what is wrong and what you propose>"`.

Spec issues are the place to discuss. Do not edit them: the build keeps each issue in step with its source and restores
edits, and says in its comment whether an open challenge exists.

## I want a change to what I build

A handed-off element changes through a normal decision.

1. Raise the change as [I have a question or idea](all-participants.md#i-have-a-question-or-idea) describes, with the
   labels of the element, and take part in its grilling.
2. When the decision's pull request is raised, review it. As the engineer you are the element's approver after
   hand-off (see [What an approval is](all-participants.md#what-an-approval-is)).
3. After the merge, the build updates your spec issue from its source.

Your approval covers the change to what you build, not the architecture as a whole. The lead architect may approve on
your behalf, or override (see [I want to act for another role](lead-architect.md#i-want-to-act-for-another-role)).
Experts for the discipline labels on the issue are still asked to review.

## I want to record where a contract is realized

A Contract Proposal is what the architecture hands to you, not the contract you publish: you may depart from it as you
realize the contract. Once your service publishes its implemented contract, record where:

1. Run `/aia:fix` with a description such as "Realization of the members API".
2. In each relationship that names the proposal, add the URL next to `metadata.specification`:
   `"realization": "https://…/openapi/v1"`. It must be an `https://` URL.
3. Run `/aia:merge`. Adding a realization changes nothing structural, so the fix needs no issue. After the build, the
   contracts in §5 and on your spec show the link in place of *Not yet provided*.

The same steps record the published contract of an external system that your component uses: at an external end the
realization is enough, and no proposal is needed.

A realization that departs from the proposal needs no challenge, and the proposal is not updated to match it. Only a
change that alters the architecture, such as a different protocol, another owner of the contract or a different
relationship, goes through a [challenge](#i-have-a-question-about-the-spec) (ADR-165).

## I want to involve Operations

When you implement your spec, involve Operations, together with the project manager. Reach them through the runtime
contacts in the component's spec issue (see [The runtime contacts](#the-runtime-contacts)). Recording Operations'
approval of the implementation as a comment on the spec issue is recommended; nothing checks it.

### The runtime contacts

At hand-off, each component records its [runtime contacts](concepts.md#roles): an Ops team, an Ops head and a hotline.
They are recorded by team and not by GitHub login, because segregation of duties may keep Operations off GitHub. A flow
may leave them out. The instance config holds defaults for the three fields, and the hand-off readiness check requires
all three for a component, from the defaults or from the hand-off pull request.

They appear in the engineering spec of the component, in the outputs, and in a note on every pull
request that touches a handed-off element. The note is information and not a finding, and it blocks nothing. The
fields are part of the element's spec source, so a change to them is a decision like any other change to a source.

## When the element is removed

A decision that removes a handed-off element also closes its spec issue, with a comment "Removed by ADR-n".

## Common pitfalls

- Treating the spec issue as your backlog. It describes what to build; your tasks live in your own repository.
- Expecting a changed spec without a decision. Changes arrive only through a merged decision.
- Deviating from the spec without saying so. It is an implicit challenge of the architecture, and if it is not made
  formally, the overall result is at risk.

## Related

Next: [Reference](reference.md), which lists the skills, labels and the fields of the spec sources.

> **Learn more** [ADR-6](../adr/0006-engineering-spec-sources.md) describes the spec in full,
> [ADR-9](../adr/0009-roles-ownership-and-review.md) the runtime contacts,
> [ADR-71](../adr/0071-experts-engineers-and-optional-approvals.md) consulting Operations on the implementation,
> [ADR-12](../adr/0012-hand-off-readiness.md) hand-off and
> [ADR-76](../adr/0076-engineers-challenge-a-spec-and-nobody-approves-it.md) challenges and
> [ADR-161](../adr/0161-contract-proposals-and-contract-realizations.md) and
> [ADR-165](../adr/0165-external-and-prose-contracts-and-the-proposal-as-a-hand-over.md) contracts.
