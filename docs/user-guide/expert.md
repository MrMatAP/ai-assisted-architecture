# Expert

The specific tasks for experts described here build on what applies to [all participants](all-participants.md). It 
is assumed you are familiar with the general [Concepts](concepts.md) of the methodology.

This page covers:

- when you are asked to take part
- what to look for when you review a decision for your discipline
- what your approval covers
- what is particular to an Operations expert

![An expert's steps in the workflow, highlighted](assets/workflow-expert.svg)

The highlighted steps are the ones in which you are asked to take part; the sections below cover what is particular to
an expert in each.

## When you are asked

You are named for a discipline in the instance's roster, the `roles.disciplines` mapping in `aia.json`. An expert
without a GitHub login is listed by name and answers through a [facilitator](all-participants.md#i-relay-for-someone).
Issues and model elements carry `discipline::<name>` labels, and you are consulted on every decision that touches yours.
In practice you meet three requests:

- **A grilling.** A participant, or you yourself, works out a question that touches your discipline, and you are asked
  the questions that concern it, [with an agent](all-participants.md#i-want-to-work-out-an-issue) or
  [on the issue](all-participants.md#i-am-grilled-on-the-issue). You are mentioned when a label for your discipline is
  added to an issue grilled on the issue.
- **A resolution to confirm.** You confirm the resolution comment with a thumbs-up or a reply, as
  [I want to confirm a resolution](all-participants.md#i-want-to-confirm-a-resolution) describes.
- **A pull request to review.** You are asked to review every pull request whose issue carries your discipline label,
  and every pull request that changes an element you approve; see
  [I want to review a decision for my discipline](#i-want-to-review-a-decision-for-my-discipline).

You may also triage issues for your discipline, as the lead architect does (see
[I want to chart the work](lead-architect.md#i-want-to-chart-the-work)).

Until a component or flow is handed off, you are among its approvers when it carries your discipline label, unless your
discipline is listed as consulted only (see below). The lead architect is its fallback when it carries none.
Operability matters to every expert, and most to operations: when a ticket is about a component or flow, the grilling
always asks which signals the element emits, how an incident is detected and handled, and what capacity and
availability it needs.

## I want to review a decision for my discipline

Review the pull request as [All participants](all-participants.md#i-want-to-review-a-pull-request-in-the-browser)
describes.

A good review for your discipline asks four things: does the decision say what must hold for your discipline, does the
model show it, do the requirements carry success criteria that would show it holds, and is anything your discipline
needs missing?

### When disciplines disagree

A disagreement between disciplines is settled on the issue, before the resolution, never argued in the pull request.

1. During the grilling, answer the question and give your reason. When experts still differ after a further round,
   the question is marked *disputed* and the lead architect is asked to decide. No resolution is posted until they
   have.
2. The lead architect decides, even when they hold one of the positions. The resolution records each position they
   decided against under **Dissent**: who held it, the discipline, the position, the reason and the decision. The ADR
   keeps it under *Considered Options*, credited to you.
3. If you disagree with a resolution already posted, reply to it with `**Objection**` followed by your reason. A
   thumbs-down alone carries no reason and does not count as one. `/aia:start` refuses to draft the decision while
   your objection is not recorded under **Dissent** when approvals are enforced; otherwise it shows the objection, and
   the pull request lists it. A revised resolution starts over: object again if it does not settle your point.

In the pull request, an objection to the substance of the decision sends the ticket back to Discovery. An objection
that the pull request does not match the resolution is an ordinary review comment. The lead architect's approval
covers a recorded dissent (see [I want to act for another role](lead-architect.md#i-want-to-act-for-another-role)).

## What your approval covers

You approve as [What an approval is](all-participants.md#what-an-approval-is) describes. Your approval covers the
decision as it affects your discipline. It does not replace the lead architect's role for the consistency of the whole
architecture, and it does not declare a hand-off. After hand-off, the engineer becomes the element's approver, and you
are still asked to review decisions whose issue carries your discipline label.

## I am an Operations expert

An operations expert is an expert like any other, for `discipline::operations`. You are consulted early, while a
component or flow is grilled, and you approve like any other expert. Your instance may also list operations as a
discipline that is consulted but never counted among the approvers, in which case an element with only that label falls
back to the lead architect.

At hand-off, each component records the team that runs it as its runtime contacts, and the engineer involves you when
they implement its spec; [I want to involve Operations](engineer.md#i-want-to-involve-operations) describes both.

When the Ops team, Ops head or hotline recorded for a component changes, ask a participant with GitHub access to raise
the change as a decision: the contacts stay as recorded until it merges.

## Related

[Reference](reference.md) lists the labels. Next: [Engineer](engineer.md).

> **Learn more** [ADR-9](../adr/0009-roles-ownership-and-review.md) defines roles and approvers,
> [ADR-59](../adr/0059-role-terms-engineer-expert-operations.md) Operations as an expert,
> [ADR-71](../adr/0071-experts-engineers-and-optional-approvals.md) experts and optional approvals and
> [ADR-11](../adr/0011-discovery-with-maps-and-grilling.md) Discovery and answering on behalf of someone.
