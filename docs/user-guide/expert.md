# Expert

This page is for experts of a discipline such as compliance, security or operations, and for the teams named as the runtime contacts of a component. After reading it you know when you
are asked to take part, how to be grilled on the topics of your discipline, how to raise a topic of your own, how to
review a decision, and what your approval means. It assumes you have read [Concepts](concepts.md).

![An expert's steps in the workflow, highlighted](assets/workflow-expert.svg)

The highlighted steps are the ones in which you are asked to take part; the sections below cover each.

## When you are asked

You are named for a discipline in the instance's roster, the `roles.disciplines` mapping in `aia.json`. Issues and model elements carry `discipline::<name>` labels,
and you are consulted on every decision that touches yours. In practice you meet three requests:

- **A grilling.** A participant, or you yourself, works out a question that touches your discipline, and you are asked
  the questions that concern it.
- **A resolution to confirm.** The resolution comment records the decision, the alternatives and the elements concerned.
  You confirm it with a thumbs-up or a reply.
- **A pull request to review.** You are asked to review every pull request whose issue carries your discipline label,
  and every pull request that changes an element you approve.

Until a component or flow is handed off, you are among its approvers when it carries your discipline label, unless your
discipline is listed as consulted only (see below). The lead
architect is its fallback when it carries none. Operability matters to every expert, and most to operations: when a
ticket is about a component or flow, the grilling always asks which signals the element emits, how an incident is
detected and handled, and what capacity and availability it needs.

## I want to be grilled on my discipline

There are two ways to be grilled. The choice is yours, per topic, and it changes nothing about the decision.

### I have access to the architecture git repository and to an agent for grilling

1. Run `/aia:discover`, naming the ticket your discipline concerns, or let it take the next ticket on the map that no
   other ticket blocks. It claims the ticket for you.
2. Answer the numbered questions. Each has a recommended answer, worded so that "yes" accepts it. The agent never
   answers its own questions.
3. Confirm the shared understanding at the end. The skill posts the resolution comment and adds its line to the map.

### I am grilled on the issue, with a facilitator's help

When the participant who claimed the issue asks for it, the issue is labelled `aia:on-issue`, each round is posted as a
comment, and you are mentioned when a label for your discipline is added.

1. Read the issue's latest round of questions. Each has a recommended answer.
2. Reply in a comment. Say where you disagree with the recommendation and why; a bare "yes" accepts it.
3. Wait for the next round or for the resolution comment.

If you have no GitHub account, a **facilitator** relays the questions to you, for example by email, and posts your
answers on your behalf. Your instance lists you by name in its roster.

1. The facilitator sends you a round of questions with their recommended answers.
2. You reply.
3. The facilitator posts your reply as a comment that starts with a statement of who answered, for example
   `**On behalf of:** Jane Example (compliance), by email on 2026-12-28`. It counts as your answer.

## I want to raise a topic

You may raise a topic for any discipline, not only your own.

1. Open an issue with the form your instance provides. Pick the disciplines and the components or flows it concerns.
2. Wait for triage. The lead architect, or an expert for the discipline, attaches the issue to the map. Experts may
   triage issues for their discipline too.

## I want to confirm a resolution

1. Read the resolution comment: the decision with its reasons, the elements concerned and the alternatives rejected.
2. Give it a thumbs-up, or reply with what must change.

## I want to review a decision

1. Open the pull request. Its title is `ADR-<n>: <title>`, after the architecture decision record (ADR) it carries.
2. Read the ADR first: it explains why the decision was made. Then check the model changes, which are what the
   architecture becomes.
3. Check the verify summary in the pull request's comment. Errors the pull request introduces must be resolved or
   deferred before merging.
4. Approve, or comment on the lines that must change. The author updates the pull request and you review again.

When the pull request changes narrative and the verify comment on it shows no narrative review, run `/aia:verify` on its branch, as
[All participants](all-participants.md#i-want-to-review-a-pull-request-that-has-no-ai-advice) describes.

A good review for your discipline asks four things: does the decision say what must hold for your discipline, does the
model show it, do the requirements carry success criteria that would show it holds, and is anything your discipline
needs missing? A comment that names the element and the requirement is more useful than a general objection.

### When disciplines disagree

Raise the disagreement on the issue, where every expert concerned can see it, and say which requirement each side
protects. The lead architect is the fallback for every role and may approve on behalf of anyone or override a missing approval.

## What your approval means

An approval is an approving pull request review, or a pull request comment whose first line starts with `**Approved**`.
Either works for people who cannot submit a review; a facilitator adds `**On behalf of:** <name>` on the next line. The
latest statement you make counts: a later `**Withdrawn**` comment, a requested change or a dismissed review withdraws
the approval, and a later approval gives it again.

Approvals are off by default: the methodology requests your review, and a merge is never blocked without it. Your
instance can turn enforcement on, and a missing approval then blocks the merge. A comment from someone who is on no
roster, and is neither an engineer nor the lead architect, is ignored; the verify comment on the pull request lists it
with the reason.

Your approval covers the decision as it affects your discipline. It does not replace the lead architect's role for the
consistency of the whole architecture, and it does not declare a hand-off. After hand-off, the engineer becomes the
element's approver, and you are still asked to review decisions whose issue carries your discipline label.

## I am an Operations expert

An operations expert is an expert like any other, for `discipline::operations`. You are consulted early, while a
component or flow is grilled, and you approve like any other expert. Your instance may also list operations as a
discipline that is consulted but never counted among the approvers, in which case an element with only that label falls
back to the lead architect.

When the engineer implements a spec, they involve you. Recording your approval of the
implementation as a comment on the spec issue is recommended; nothing checks it.

### What is recorded about the team that runs an element

At hand-off, each component records its **runtime contacts**: an Ops team, an Ops head and a hotline. They are recorded
by team and not by GitHub login, because segregation of duties may keep Operations off GitHub. A flow may leave them
out. The instance config holds defaults for the three fields, and the hand-off readiness check requires all three for a
component, from the defaults or from the hand-off pull request.

They appear in the engineering spec of the component, in the generated documentation, and in a note on every pull
request that touches a handed-off element. The note is information and not a finding, and it blocks nothing. The
fields are part of the element's spec source, so a change to them is a decision like any other change to a source; ask
a participant with GitHub access to raise it.

## Good practice

- When your input shapes an answer, ask the participant who claimed the issue to have it grilled on the issue
  (`aia:on-issue`), so you take part before the resolution and not only after it.
- Keep your contact details in the runtime contacts current: they stay as recorded until a change to the spec source
  is merged.

## Common pitfalls

- A thumbs-up on a resolution comment is not an approval of the pull request. You still review the pull request.
- Expecting your approval to block a merge. It does so only when the instance enforces approvals.
- Assuming the methodology will tell you when something changes. Except on issues grilled on the issue (`aia:on-issue`), where you are mentioned, it records you and does not notify you.

## Related

[Reference](reference.md) lists the labels. Next: [Engineer](engineer.md).

> **Learn more** [ADR-9](../adr/0009-roles-ownership-and-review.md) defines roles and approvers,
> [ADR-71](../adr/0071-experts-engineers-and-optional-approvals.md) experts and optional approvals,
> [ADR-74](../adr/0074-an-approval-is-a-review-or-a-comment.md) approval comments and
> [ADR-11](../adr/0011-discovery-with-maps-and-grilling.md) Discovery and answering on behalf of someone.
