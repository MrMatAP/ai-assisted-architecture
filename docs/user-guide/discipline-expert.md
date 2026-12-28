# Discipline expert

This page is for experts of a discipline such as compliance or security. After reading it you know when you are asked
to take part, how to answer with or without a GitHub account, and what your approval means. It assumes you have read
[Concepts](concepts.md).

![A discipline expert's steps in the workflow, highlighted](assets/workflow-discipline-expert.svg)

The highlighted steps are the ones in which you are asked to take part; the sections below cover each.

## When you are asked

You are named for a discipline in the instance's roster. Issues and model elements carry `discipline::<name>` labels, and
you are consulted on every decision that touches yours. In practice you meet three requests:

- **A grilling on an issue.** When the participant who claimed the issue asks for it, the issue is labelled `aia:on-issue`, the rounds are posted
  as comments, and you are mentioned when a label for your discipline, or an element you approve, is added.
- **A resolution to confirm.** The resolution comment records the decision, the alternatives and the elements concerned.
  You confirm it with a thumbs-up or a reply.
- **A pull request to review.** You are asked to review every pull request whose issue carries your discipline label,
  and every pull request that changes an element you approve.

Until a component or flow is handed off, you are among its approvers when it carries your discipline label. The lead
architect is its fallback when it carries none.

## I have a GitHub account

### I want to answer a grilling on an issue

1. Read the issue's latest round of questions. Each has a recommended answer.
2. Reply in a comment. Say where you disagree with the recommendation and why; a bare "yes" accepts it.
3. Wait for the next round or for the resolution comment.

### I want to confirm a resolution

1. Read the resolution comment: the decision with its reasons, the elements concerned and the alternatives rejected.
2. Give it a thumbs-up, or reply with what must change.

### I want to review a decision

1. Open the pull request. Its title is `ADR-<n>: <title>`.
2. Read the ADR first: it explains why the decision was made. Then check the model changes, which are what the
   architecture becomes.
3. Check the verify summary in the pull request's comment. Errors the pull request introduces must be resolved or
   deferred before merging.
4. Approve, or comment on the lines that must change. The author updates the pull request and you review again.

By default, the methodology requests your review but does not block a merge without it. If your instance enforces review,
a merge without your approval is blocked.

## I have no GitHub account

A **facilitator** relays questions to you, for example by email, and posts your answers on your behalf. You do not need
to do anything special. Your instance lists you by name in its roster.

1. The facilitator sends you a round of questions with their recommended answers.
2. You reply.
3. The facilitator posts your reply as a comment that starts with a statement of who answered, for example
   `**On behalf of:** Jane Example (compliance), by email on 2026-12-28`. It counts as your answer.

For a pull request, the facilitator posts an approving review whose text starts with `**On behalf of:** <your name>`. It
counts as your approval; one review never counts for both of you. A facilitator can also give you a preview of the
documentation.

## What your approval covers

Your approval covers the decision as it affects your discipline. It does not replace the lead architect's role for the
consistency of the whole architecture, and it does not declare a hand-off. After hand-off, the engineer becomes the
element's approver, and you are still consulted on decisions that touch your discipline.

## Good practice

- When your input shapes an answer, ask the participant who claimed the issue to have it grilled on the issue
  (`aia:on-issue`), so you take part before the resolution and not only after it.

## Common pitfalls

- A thumbs-up on a resolution comment is not an approval of the pull request. You still review the pull request.

## Related

[Reference](reference.md) lists the labels. Next: [Engineer](engineer.md).

> **Learn more** [ADR-9](../adr/0009-roles-ownership-and-review.md) defines roles and approvers, [ADR-11](../adr/0011-discovery-with-maps-and-grilling.md) Discovery and answering on behalf of someone.
