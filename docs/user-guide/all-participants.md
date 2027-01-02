# All participants

This page holds the tasks every participant shares, whatever their role, whether they work through GitHub issues or
through git and an agent. The lead architect, experts and engineers are all participants: their pages build on this one
and cover only the tasks of their role. It assumes you have read [Concepts](concepts.md).

This page covers:

- choosing how to be grilled
- raising a question, working it out, being grilled on the issue, and confirming a resolution
- releasing a ticket you will not finish
- turning a resolution into a decision, and responding to review
- reviewing a pull request, with or without AI advice, and what an approval is
- relaying for someone who has no GitHub account
- what to do when a skill stops or verify reports an error you cannot resolve
- writing narrative
- small fixes and questions about the methodology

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

You may raise a topic for any discipline, not only your own.

1. Open an issue with the form your instance provides. It asks for the disciplines the question touches and the
   components and flows it concerns; pick what you know and leave the rest to the grilling.
2. Wait for triage. The lead architect, or an expert for the discipline, attaches the issue to the map.

You can also comment on any open issue.

## I want to work out an issue

1. Run `/aia:discover`, naming the ticket, or let it take the next ticket on the map that no other ticket blocks. It claims the
   ticket for you; it refuses a ticket someone else claimed.
2. Answer the numbered questions. Each has a recommended answer, worded so that "yes" accepts it. The agent never answers
   its own questions: the resolution comes from you.
3. Say so if you want others to take part on the issue itself; [I am grilled on the issue](#i-am-grilled-on-the-issue)
   describes what they see.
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

## I am grilled on the issue

When the participant who claimed an issue asks for it, the issue is labelled `aia:on-issue`, each round is posted as a
comment, and you are mentioned when you are an approver or an expert concerned.

1. Read the issue's latest round of questions. Each has a recommended answer.
2. Reply in a comment. Say where you disagree with the recommendation and why; a bare "yes" accepts it. No signature
   is needed: your login is the record. You may answer a question you asked yourself, like anyone else.
3. Wait for the next round or for the resolution comment.

If you have no GitHub account, a facilitator sends you the rounds, for example by email, and posts your replies on your
behalf (see [I relay for someone](#i-relay-for-someone)). They count as your answers.

## I want to confirm a resolution

You are asked to confirm a resolution when you are an approver of an element it concerns, or an expert for one of its
disciplines.

1. Read the resolution comment: the decision with its reasons, the elements concerned and the alternatives rejected.
2. Give it a thumbs-up, or reply with what must change. To object, start the reply with `**Objection**` and give your
   reason; [When disciplines disagree](expert.md#when-disciplines-disagree) says what happens next.

`/aia:start` warns when the approvers have not confirmed the resolution, and handles objections as
[When disciplines disagree](expert.md#when-disciplines-disagree) describes.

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
   for the issue's disciplines, are asked to review: the check requests their reviews on GitHub, and mentions in a new
   comment anyone it cannot request, such as someone who is not a collaborator. For an expert without a GitHub login,
   that comment asks you to arrange a facilitator. Nobody is asked when the instance ignores approvals.
2. Change what they ask for on your branch.
3. Run `/aia:merge` again. It updates the pull request.

When the pull request merges, it becomes one squash commit, the issue closes and the branch is deleted. Your next
`/aia:start` cleans up your local copy of it.

## I want to review a pull request in the browser

1. Open the pull request. Its title is `ADR-<n>: <title>`, after the architecture decision record (ADR) it carries.
2. Read the ADR first: it explains why the decision was made. Then check the model changes, which are what the
   architecture becomes. If you want to see the documentation, ask the author or a facilitator for a preview.
3. Check the verify summary in the pull request's comment, updated on every run. Errors the pull request introduces must
   be resolved or deferred before merging. The comment also names the handed-off elements the pull request touches,
   with their runtime contacts.
4. Approve (see [What an approval is](#what-an-approval-is)), or comment on the lines that must change. The author
   updates the pull request and you review again.

A comment that names the element and the requirement is more useful than a general objection. When the pull request
changes narrative and its verify comment shows no narrative review, get one as
[I want to review a pull request that has no AI advice](#i-want-to-review-a-pull-request-that-has-no-ai-advice)
describes.

## What an approval is

An approval is an approving pull request review, or a pull request comment whose first line starts with `**Approved**`.
The comment works for people who cannot submit a review; a facilitator adds `**On behalf of:** <name>` on the next line.
The latest statement counts: a later `**Withdrawn**` comment, a requested change or a dismissed review withdraws the
approval, and a later approval gives it again.

Whether a missing approval blocks a merge depends on `review.approvals`, which does not enforce by default; see
[Approvals](concepts.md#approvals). When you are an approver of the element yourself, your own approval counts and is
recorded as a self-approval. An approval counts only from an expert on the roster for the decision's disciplines, the
element's engineer, or the lead architect. Anyone else's is ignored, and `/aia:verify` lists it with the reason in its
pull request comment, as information that never blocks.

Each approval or withdrawal, as a review or as a comment, re-runs the `aia-verify` check, so the pull request's status
and its verify comment follow it within minutes. That run gives no AI advice, and the advice of the last change stays
in the comment. If the check does not update, ask the lead architect to re-run it.

What an approval covers depends on the role: see [Expert](expert.md#what-your-approval-covers),
[Engineer](engineer.md#i-want-a-change-to-what-i-build) and
[Lead architect](lead-architect.md#i-want-to-act-for-another-role).

## I want to review a pull request that has no AI advice

CI does not run the narrative review. As a reviewer, run `/aia:verify` on the pull request's branch to get it.

1. Check out the pull request's branch.
2. Run `/aia:verify`. It reviews the narrative files the branch changes and reports each finding as `AIA-A002` advice
   with its review rating (see [Concepts](concepts.md#checking-consistency)).
3. Post the findings you agree with as comments on the pull request. The author decides, because advice never blocks.

## I relay for someone

You are a facilitator when you relay questions to an expert who has no GitHub account and post their answers.

1. Send the expert a round of questions with the recommended answers, for example by email.
2. When they answer, post the reply as a comment that starts with who answered and how it reached you, for example
   `**On behalf of:** Jane Example (compliance), by email on 2026-12-28`. It counts as their answer, not yours.
3. For a pull request, post their approval on their behalf (see [What an approval is](#what-an-approval-is)), with
   `**On behalf of:** <name>`. It counts as their approval; one review never counts for both of you. It counts only
   when `<name>` is a roster entry without a GitHub login and you have write access to the repository. A statement
   on behalf of someone with a login counts for nobody: they approve for themselves. `/aia:verify` lists every
   on-behalf statement it ignores, with the reason.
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
2. If it is deferrable and you cannot resolve it now, open a follow-up issue and add an entry to `src/deferrals.yml`
   with the finding, the issue and a reason.
3. The lead architect approves the deferral with the pull request. Some errors cannot be deferred; the [reference](reference.md#findings-and-severities) names them.

## I want to write narrative

You write the Arc42 narrative in `src/architecture/NN-<slug>.md`; the chapters, and which need your prose, are in
[Concepts](concepts.md#the-arc42-documentation). Write prose there, not the generated content: the build adds its
blocks after your text, or where you place a directive such as `<!-- aia:flows -->`. There are three ways in.

- **With a decision.** When you run `/aia:start`, the narrative writer, the [agent](reference.md#agents) that drafts
  narrative for a skill, drafts the chapters the decision affects. It is also told which narrative-led chapters are
  still empty, and drafts one only when the decision supplies its content. The narrative reviewer checks the draft
  first, then you accept, edit or skip each file before the pull request.
- **As a fix.** To write or correct prose that no decision changes, [make a small fix](#i-want-to-fix-something-small):
  run `/aia:fix`, edit the file and run `/aia:merge`. For example, the privacy expert states that patron records stay
  in the EU: put the sentence verbatim into `src/architecture/02-constraints.md`. If the constraint should also be in
  the model, raise an issue for it: a constraint in the model is a decision, and the grilling records why it holds.
- **From the root map.** When the lead architect charts the root map and §1 is still empty, `/aia:discover` drafts
  §1 Introduction and Goals from the map's **Destination** and **Notes**. Once the lead architect confirms it, the
  skill raises it from `aia/fix-introduction-and-goals` in a pull request of its own.

`/aia:preview` shows the result before it merges. `/aia:verify` lists the narrative-led chapters still empty on `main`
together, on one information line ("Not yet written: …") that never blocks. A pull request that empties one gets
the warning AIA-W004.

> **Note** a later decision may propose changes to a file you wrote. You still accept, edit or skip each one, and the
> pull request is reviewed.

## I want to fix something small

A description, a label, metadata or narrative prose that changes nothing structural may skip the issue and the ADR.

1. Run `/aia:fix` and give a short description. It creates the branch `aia/fix-<slug>` from the latest `main`.
2. Make the change and run `/aia:merge`. The pull request is titled `Fix: <description>`.

`/aia:verify` sends any pull request with a structural change back through the full workflow.

## I have a question about the methodology

Run `/aia:feedback`. It drafts a question or proposal in generic terms, checks it for your instance's names so that
nothing private leaks, and files it with the repository your instance configures, by default the methodology repository, only after you confirm.

## Good practice

- Run `/aia:catchup` before `/aia:merge` when `main` has moved.
- Keep your branch short-lived: one branch per issue, merged soon, stays close to `main`, which keeps conflicts small.
- When your input shapes an answer, ask the participant who claimed the issue to have it grilled on the issue
  (`aia:on-issue`), so you take part before the resolution and not only after it.

## Common pitfalls

> **Warning** never edit files under `generated/`, never rebase a branch and never force-push. The skills
> refuse to run on `main`, a pull request that edits outputs is rejected, and the next build would overwrite them.

> **Warning** a pull request that changes **only** files under `generated/` gets no `aia-verify` check at
> all: the check skips such pull requests, because only the build's own pull requests should change nothing else
> (#101). Where `main` requires the check, the pull request waits for it forever instead of failing with AIA-E002, and
> cannot merge. Close it, and make the change in the sources the build renders from. A pull request that changes
> outputs together with anything else still gets the check, which rejects it with AIA-E002.

- Editing a merged ADR to change a decision. Write a new ADR that supersedes it instead.
- Asking the agent to resolve a grilling for you. It records only what you confirm.
- Answering "yes" to every recommendation without reading it. A recommendation is a proposal, and your confirmation is the
  decision.
- Running `/aia:start` before the approvers have confirmed the resolution. It warns, but the pull request then starts
  with questions it could have settled.
- Taking a thumbs-up on a resolution comment for an approval of the pull request. The pull request still needs review.
- Expecting a missing approval to block a merge. It does so only when the instance enforces approvals.
- Assuming the methodology will tell you about everything. It asks you to review a pull request that needs your
  approval, and mentions you on issues grilled on the issue (`aia:on-issue`). Anything else, such as a decision merging
  or a ticket closing, reaches you only through GitHub's own notifications.

## Related

[Reference](reference.md) lists every skill, branch name and label. Next: [Lead architect](lead-architect.md).

> **Learn more** [ADR-14](../adr/0014-issue-branch-mechanics.md) describes the branch mechanics in full,
> [ADR-11](../adr/0011-discovery-with-maps-and-grilling.md) Discovery and answering on behalf of someone,
> [ADR-74](../adr/0074-an-approval-is-a-review-or-a-comment.md) approval comments,
> [ADR-13](../adr/0013-arc42-generated-and-narrative.md) and
> [ADR-67](../adr/0067-start-drafts-narrative-with-the-narrative-writer.md) how narrative is drafted, and
> [ADR-106](../adr/0106-sources-drafts-and-outputs-in-three-folders-and-narrative-only-where-it-leads.md) which chapters
> need it.
