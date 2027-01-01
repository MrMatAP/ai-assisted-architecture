# All participants

This page holds the tasks every participant shares, whatever their role, whether they work through GitHub issues or
through git and an agent. The lead architect, experts and engineers are all participants: their pages build on this one
and cover only the tasks of their role. After reading it you can raise a question, work it out to a resolution, turn the
resolution into a decision, respond to review, and relay for someone who has no GitHub account. It assumes you have read
[Concepts](concepts.md).

![A participant's steps in the workflow, highlighted](assets/workflow-participant.svg)

The highlighted steps are the ones you take as a participant; the sections below cover each.

## Choose how to be grilled

There are two ways to be grilled. You may mix them, per topic; the choice changes nothing about the decision.

- **I have access to the architecture git repository and to an agent for grilling.** You run the `/aia:*` skills to work
  out a decision with the agent's help, propose it in a pull request, and preview the documentation locally. Your lead
  architect tells you to install the plugin once per clone. With Claude Code:

  ```sh
  claude plugin install aia@aia --scope project
  ```

  The plugin is also packaged for GitHub Copilot and Codex CLI, which are not yet tested; see
  [Reference](reference.md#agents).

- **I am grilled on an issue, with a facilitator's help.** You discuss in issues and review pull requests in the GitHub
  web interface, and need no local tooling. A facilitator relays the questions when you have no GitHub account, and gives
  you a preview of the documentation when you want one.

## I have a question or idea

1. Open an issue with the form your instance provides. It asks for the disciplines the question touches and the
   components and flows it concerns; pick what you know and leave the rest to the grilling.
2. Wait for triage. The lead architect, or an expert for the discipline, attaches the issue to the map.

You can also comment on any open issue.

## I want to work out an issue

1. Run `/aia:discover`, naming the ticket, or let it take the next ticket on the map that no other ticket blocks. It claims the
   ticket for you; it refuses a ticket someone else claimed.
2. Answer the numbered questions. Each has a recommended answer, worded so that "yes" accepts it. The agent never answers
   its own questions: the resolution comes from you.
3. Say so if you want others to take part on the issue itself. The issue is then labelled `aia:on-issue`, each round is
   posted as a comment, and the approvers and experts concerned are mentioned. An expert without GitHub answers
   through a facilitator.
4. Confirm the shared understanding at the end. The skill posts the resolution comment, adds its line to the map and
   opens new tickets for follow-ups. Nothing is recorded without your confirmation.

If you stop part-way, run `/aia:discover` again: it resumes from `build/grilling/<issue>.md`, a local file git ignores.

### A grilling round and its resolution

A round looks like this, on a ticket about the library example's lending component:

```
❓ Q1 - Loan period: How long may a patron keep a book before it is due?
➡️ Four weeks, renewable once.
```

"Yes" accepts the recommendation. "Three weeks, no renewal" replaces it, and the agent records your answer. When every
branch is settled, you confirm the shared understanding and the skill posts a resolution comment such as:

```
Resolution: a loan lasts four weeks and can be renewed once; every loan has a due date.
Elements concerned: component::lending. Confirmed by: the participant, the privacy expert.
```

## I want to release a ticket I will not finish

1. Run `/aia:unclaim` for the issue. It unassigns you and posts a comment saying who released it; you may add a reason.
2. If it refuses, read why: a closed issue cannot be unclaimed, and an open pull request that closes the issue must be
   closed first. Only the assignee or the lead architect may release a claim.
3. A local branch of the issue with unpushed commits is kept, never deleted.

## I want to turn a resolved issue into a decision

1. Run `/aia:start` for the issue. It updates `main`, creates the branch `aia/<issue>-<slug>` and drafts the ADR, the model
   changes, the narrative, the spec sources and the views from the resolution, asking you to accept or change each part.
   It refuses an issue without a resolution comment, and warns when approvers have not confirmed it.
2. Run `/aia:verify` to check consistency. Resolve each error your change introduces, or ask for a deferral (see below).
3. Run `/aia:preview` to see the complete documentation with your change. It renders into `build/preview`, which git
   ignores, stamped as a preview.
4. When others have merged into `main` in the meantime, run `/aia:catchup`. It merges the latest `main` into your
   branch, never rebasing, then runs `/aia:verify` and shows each conflict with a proposed resolution for you to
   confirm. It never rewrites another participant's ADR. When the merge changes narrative files, the narrative reviewer
   reviews them; its findings are advice and never block.
5. Run `/aia:merge` to raise the pull request. It merges `main` in again, verifies, and asks you to confirm the title
   and body. The pull request is titled `ADR-<n>: <title>` and closes the issue.

### One issue, several decisions

When an issue settles more than one independent decision, `/aia:start` asks for a split number and creates the branch
`aia/<issue>.<n>-<slug>` for each part. Every pull request but the last refers to the issue with `Refs #<issue>`, and the
last one closes it.

### A conflict after catching up

When `/aia:catchup` merges the latest `main` and two decisions changed the same model element, it shows the conflict
with a proposed resolution. For example, if both branches added a requirement to the same component spec, the proposal
keeps both requirements and renumbers yours. You confirm or edit it, and it never rewrites the other participant's ADR.

## I want to respond to review

1. Read the comments on the pull request. The approvers of the elements your ADR names, and the experts
   for the issue's disciplines, are asked to review.
2. Change what they ask for on your branch.
3. Run `/aia:merge` again. It updates the pull request.

When you are an approver of the element yourself, your own approval counts and is recorded as a self-approval.
Approvals are requested and, by default, not enforced; a missing one blocks a merge only when the instance turns
enforcement on.

When the pull request merges, it becomes one squash commit, the issue closes and the branch is deleted. Your next
`/aia:start` cleans up your local copy of it.

## I relay for someone

You are a facilitator when you relay questions to an expert who has no GitHub account and post their answers.

1. Send the expert a round of questions with the recommended answers, for example by email.
2. When they answer, post the reply as a comment that starts with who answered and how it reached you, for example
   `**On behalf of:** Jane Example (compliance), by email on 2026-12-28`. It counts as their answer, not yours.
3. For a pull request, post their approval on their behalf, as an expert does for themselves (see
   [Expert](expert.md#what-your-approval-means)), with `**On behalf of:** <name>`. It counts as their approval; one review
   never counts for both of you.
4. When the person disagrees afterwards, post their new statement the same way: the latest statement counts, and a
   `**Withdrawn**` comment withdraws an approval.

## When a skill stops

A skill that refuses tells you why. The usual reasons:

- The issue has no resolution comment: run `/aia:discover` first.
- A pull request already exists for the issue, or a local branch of the issue exists: `/aia:start` offers to switch to it.
- The ticket is claimed by someone else: ask them, or the lead architect, to release it with `/aia:unclaim`.
- Your branch is stale: run `/aia:catchup`, never rebase.
- `/aia:verify` reports an error your change introduces: resolve it, or defer it (see below).

## I found a verify error I cannot resolve

1. Ask whether the error comes from your change. Only errors your pull request introduces block it.
2. If it is deferrable and you cannot resolve it now, open a follow-up issue and add an entry to `docs/deferrals.yml`
   with the finding, the issue and a reason.
3. The lead architect approves the deferral with the pull request. Some errors cannot be deferred; the [reference](reference.md#findings-and-severities) names them.

## I want to fix something small

A description, a label or metadata that changes nothing structural may skip the issue and the ADR.

1. Run `/aia:fix` and give a short description. It creates the branch `aia/fix-<slug>` from the latest `main`.
2. Make the change and run `/aia:merge`. The pull request is titled `Fix: <description>`.

`/aia:verify` sends any pull request with a structural change back through the full workflow.

## I want to review a pull request in the browser

1. Open the pull request. Its comment, updated on every run, summarises the verify findings and names the handed-off
   elements it touches with their Ops team, Ops head and hotline.
2. Review the ADR for the decision and the model changes for the facts. If you want to see the documentation, ask the
   author or a facilitator for a preview.
3. Approve or comment. Reviews you post on behalf of an expert without GitHub start with `**On behalf of:** <name>`,
   followed by how the answer reached you.

## I want to review a pull request that has no AI advice

CI does not run the narrative review. As a reviewer, run `/aia:verify` on the pull request's branch to get it.

1. Check out the pull request's branch.
2. Run `/aia:verify`. It reviews the narrative files the branch changes and reports each finding as `AIA-A002` advice
   with its review rating (see [Concepts](concepts.md#checking-consistency)).
3. Post the findings you agree with as comments on the pull request. The author decides, because advice never blocks.

## I have a question about the methodology

Run `/aia:feedback`. It drafts a question or proposal in generic terms, checks it for your instance's names so that
nothing private leaks, and files it with the repository your instance configures, by default the methodology repository, only after you confirm.

## Good practice

- Run `/aia:catchup` before `/aia:merge` when `main` has moved.
- Keep your branch short-lived: one branch per issue, merged soon, stays close to `main`, which keeps conflicts small.

## Common pitfalls

> **Warning** never edit files under `docs/architecture/`, never rebase a branch and never force-push. The skills
> refuse to run on `main`, and a pull request that edits outputs is rejected.

- Editing a merged ADR to change a decision. Write a new ADR that supersedes it instead.
- Asking the agent to resolve a grilling for you. It records only what you confirm.
- Answering "yes" to every recommendation without reading it. A recommendation is a proposal, and your confirmation is the
  decision.
- Running `/aia:start` before the approvers have confirmed the resolution. It warns, but the pull request then starts
  with questions it could have settled.

## Related

[Reference](reference.md) lists every skill, branch name and label. Next: [Expert](expert.md).

> **Learn more** [ADR-14](../adr/0014-issue-branch-mechanics.md) describes the branch mechanics in full, [ADR-11](../adr/0011-discovery-with-maps-and-grilling.md) Discovery.
