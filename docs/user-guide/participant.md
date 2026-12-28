# Participant

This page is for anyone who contributes to the architecture, whether through GitHub issues or through git and Claude
Code. After reading it you can raise a question, work it out to a resolution, turn the resolution into a decision, and
respond to review. It assumes you have read [Concepts](concepts.md).

![A participant's steps in the workflow, highlighted](assets/workflow-participant.svg)

The highlighted steps are the ones you take as a participant; the sections below cover each.

## Choose how to contribute

You can mix the two ways, per topic.

- **Through issues.** You discuss in issues and review pull requests in the GitHub web interface. You need no local
  tooling. A facilitator gives you a preview of the documentation when you want one.
- **Through git and Claude Code.** You run the `/aia:*` skills to work out a decision with AI assistance, propose it in
  a pull request, and preview the documentation locally. Your lead architect tells you to install the plugin once per
  clone:

  ```sh
  claude plugin install aia@aia --scope project
  ```

## I have a question or idea

1. Open an issue with the form your instance provides. It asks for the disciplines the question touches and the
   components and flows it concerns; pick what you know and leave the rest to the grilling.
2. Wait for triage. The lead architect, or an expert for the discipline, attaches the issue to the map.

You can also comment on any open issue.

## I want to work out an issue

1. Run `/aia:discover`, naming the ticket, or let it take the next ticket on the map that no other ticket blocks. It claims the
   ticket for you; it refuses a ticket someone else claimed.
2. Answer the numbered questions. Each has a recommended answer, worded so that "yes" accepts it. The AI never answers
   its own questions: the resolution comes from you.
3. Say so if you want others to take part on the issue itself. The issue is then labelled `aia:on-issue`, each round is
   posted as a comment, and the approvers and experts concerned are mentioned. A discipline expert without GitHub
   answers through a facilitator.
4. Confirm the shared understanding at the end. The skill posts the resolution comment, adds its line to the map and
   opens new tickets for follow-ups. Nothing is recorded without your confirmation.

If you stop part-way, run `/aia:discover` again: it resumes from `build/grilling/<issue>.md`, a local file git ignores.

## I want to turn a resolved issue into a decision

1. Run `/aia:start` for the issue. It updates `main`, creates the branch `aia/<issue>-<slug>` and drafts the ADR, the model
   changes, the narrative, the spec sources and the views from the resolution, asking you to accept or change each part.
   It refuses an issue without a resolution comment, and warns when approvers have not confirmed it.
2. Run `/aia:verify` to check consistency. Resolve each error your change introduces, or ask for a deferral (see below).
3. Run `/aia:preview` to see the complete documentation with your change. It renders into `build/preview`, which git
   ignores, stamped as a preview.
4. When others have merged into `main` in the meantime, run `/aia:catchup`. It merges the latest `main` into your
   branch, never rebasing, then runs `/aia:verify` and shows each conflict with a proposed resolution for you to
   confirm. It never rewrites another participant's ADR.
5. Run `/aia:merge` to raise the pull request. It merges `main` in again, verifies, and asks you to confirm the title
   and body. The pull request is titled `ADR-<n>: <title>` and closes the issue.

## I want to respond to review

1. Read the reviewers' comments in the pull request. The approvers of the elements your ADR names, and the experts
   for the issue's disciplines, are asked to review.
2. Change what they ask for on your branch.
3. Run `/aia:merge` again. It updates the pull request.

When you are an approver of the element yourself, your own approval counts and is recorded as a self-approval.

When the pull request merges, it becomes one squash commit, the issue closes and the branch is deleted. Your next
`/aia:start` cleans up your local copy of it.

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
- Asking the AI to resolve a grilling for you. It records only what you confirm.

## Related

[Reference](reference.md) lists every skill, branch name and label. Next: [Discipline expert](discipline-expert.md).

> **Learn more** [ADR-14](../adr/0014-issue-branch-mechanics.md) describes the branch mechanics in full, [ADR-11](../adr/0011-discovery-with-maps-and-grilling.md) Discovery.
