# Lead architect

The specific tasks for the lead architect described here build on what applies to [all 
participants](all-participants.md). It is assumed you are familiar with the general [Concepts](concepts.md) of the methodology.

This page covers:

- setting up an instance and upgrading its methodology release
- charting the work and triaging issues
- approving a deferral
- changing the architecture version
- handing off a component or flow
- acting for another role, and running an instance alone or in a small team
- handing over the lead architect role
- following the build, with a first week as an example

![The lead architect's steps in the workflow, highlighted](assets/workflow-lead-architect.svg)

The highlighted steps are the ones you take as lead architect; the sections below cover each, together with setting up the instance.

## I want to set up an instance

The methodology is not released yet, so these commands work only once the first release exists. You need a clone of an
existing GitHub repository for the system. The methodology never creates repositories or changes
their visibility, access or settings.

1. Install the `aia` plugin for your user, pinned to a methodology release:

   ```sh
   claude plugin install aia --marketplace MrMatAP/ai-assisted-architecture#vX.Y.Z
   ```

2. In your clone, run `/aia:bootstrap`. It interviews you in numbered rounds and proposes an answer to each question:
   the system's name and one-line description, the methodology release (the latest), the lead architect (you), the
   disciplines and their experts (checked against the repository's collaborators; an expert without a GitHub login may
   be listed by name; it suggests `operations` as a discipline), the default runtime contacts (Ops team, Ops head and
   hotline), whether the build's pull requests open with auto-merge (on), how approvals are managed (approvers are
   notified, not enforced), whether you may approve your own decisions (on), and the branding (neutral, or your
   colours, font and logo).
3. Confirm. The skill writes `aia.json`, the empty model, the folders for ADRs, narrative, specs, views and branding,
   the workflow files that call the methodology's reusable workflows, the pinned plugin settings in
   `.claude/settings.json`, the issue forms, the labels, and an "Agent skills" section in `AGENTS.md` (an existing `CLAUDE.md` gets one line that points to it) with `docs/agents/*.md`, which
   tell other skills how to file issues and name ADRs. On `main` it creates the branch `aia/bootstrap`; it asks
   whether to open a pull request.
4. If the system already exists, accept the offer of a *baseline issue*. It lists the kinds of sources worth linking:
   structured specs, service catalogues, infrastructure as code, documents and diagrams, and runtime evidence. The
   baseline then runs through the normal workflow: the AI takes stock of the linked sources and proposes candidate
   model elements on the issue, grilling settles their boundaries, ids and disciplines, and the pull request holds the
   baseline ADR. Sources are linked, never copied.
5. Work through the checklist of repository settings the skill prints. The methodology needs:
   - a ruleset on `main` that allows changes only through pull requests, requires the `aia-verify` check with the
     branch up to date, and forbids force pushes and deletion
   - squash merging only, auto-merge allowed, and head branches deleted automatically
   - GitHub Actions allowed to create pull requests
   - a token of yours that can re-run workflows ("Actions: write"), for when an approval does not re-run the
     `aia-verify` check by itself

   Where your GitHub plan does not offer branch protection, these rules hold by convention and `aia-verify` runs as an
   advisory check.

   Prefer a private repository in an organisation, with forking turned off. An approval or a comment re-runs the
   `aia-verify` check with the repository's own token, and GitHub lets forking be turned off only for private or
   internal repositories of an organisation. The skill reports whether forking is allowed, and changes nothing.

   The smallest setup, with no AI advice in CI and no enforced approvals, is fully supported: approvals still re-run
   the check, and nothing needs an API key.
6. Tell every participant to trust the folder and install the plugin once per clone, with the install command in
   [Choose how to be grilled](all-participants.md#choose-how-to-be-grilled).

> **Note** running `/aia:bootstrap` again on an existing instance first asks whether to change configuration or to
> upgrade the methodology release. It proposes the configured lead architect, not you; naming someone else is a
> handover (see below). A configuration change goes on `aia/bootstrap-settings-<yyyymmdd>`, and before it writes, it
> lists the files, issue-form options and labels that change.

## I want to upgrade the methodology release

1. Run `/aia:bootstrap` and choose the upgrade. It asks for the target release and refuses one older than the pinned one.
2. It creates the branch `aia/upgrade-<x.y.z>` and moves three pins together: `methodology` in `aia.json`, the commit hash in every workflow
   file, and the marketplace reference in `.claude/settings.json`, which pins the plugin for Claude Code. An instance
   may delete the pin of an agent it does not use; the upgrade then leaves it deleted and moves only the pins present.
   It also writes the issue forms and creates the labels the new release adds.
3. Read the findings it reports: findings that a new release adds on existing content are warnings, not errors.
4. Merge the pull request, and tell participants to update their plugin and restart their agent; until they do, the
   skills warn that the plugin and the instance's pin differ, and print the commands to fix it. One machine runs one methodology release at
   a time (see [Agents](reference.md#agents)), so upgrade the other instances you work on from the same machine too.

## I want to chart the work

1. Run `/aia:discover` and ask it to chart the root map. The map is an issue titled "Map: <system> architecture" with
   the destination "every component and flow ready for hand-off".
2. Add the questions you already know as tickets. Each ticket carries the taxonomy labels that apply; it needs none to
   begin with, because labels may result from the grilling. When you define a topic to grill, add the discipline
   labels that apply, so the experts concerned are asked.
3. Keep the map current as participants resolve tickets: each resolution adds a line to it. For a new question, ask
   `/aia:discover` to add a ticket to the map: it phrases the ticket with you, labels it and links it, without
   charting again.
4. Triage issues that others open outside the map. New ones carry `needs-triage`. Attach each to the map, keep it on its
   own, or close it as `wontfix`. Experts may triage issues for their discipline too.
5. Give a component or flow a sub-map only when its questions no longer fit on the root map.
6. Mark an open question that may be settled during engineering with `aia:after-handoff`, so it does not hold back
   hand-off. The label holds for every element the question concerns; when it may wait for some of them but not for
   others, split it into one ticket per case.

## I want to approve a deferral

An error that a pull request introduces must be resolved or deferred. A deferral is an entry in `docs/deferrals.yml` with
the finding, a follow-up issue and a reason.

1. Review the pull request that adds or changes `docs/deferrals.yml`.
2. Check that the follow-up issue exists and that the reason is specific.
3. Approve only if the deferral is acceptable. Some errors cannot be deferred; see the [reference](reference.md#findings-and-severities).
   Until you approve, `/aia:verify` reports AIA-W011, an error when approvals are enforced. When you defer an error of
   your own pull request, your approval counts only if `review.lead_self_approval` is on.

A deferral that is no longer needed shows up as a warning; ask the author to remove the entry.

## I want to change the architecture version

1. Decide whether the change is major or minor.
2. Run `/aia:version-bump`. It asks which, creates the branch `aia/version-<major>.<minor>` from the latest `main`,
   changes `version` in `aia.json` and opens the pull request. It warns if you are not the lead architect.
3. Approve it, even though you opened it: until you do, `/aia:verify` reports AIA-W011. Then merge it. The next build
   releases under the new major.minor. Never change the version inside a decision's pull
   request: concurrent decisions would clash over it.

## I want to hand off a component or flow

1. Check that the element is stable: its open questions are settled or labelled `aia:after-handoff`, and its spec has
   user stories, requirements and success criteria.
2. Make sure its engineer is known as a GitHub login, and that its
   [runtime contacts](engineer.md#the-runtime-contacts) are known, or covered by the defaults in `aia.json`. A flow may
   omit them.
3. Run `/aia:handoff` for the element. A flow is handed off with or after all its components, so name them together.
   The skill records the engineer and the runtime contacts, sets the hand-off date and runs the readiness check, then opens the pull request.
4. Resolve the criteria the check reports as failing. A refused hand-off keeps its edits committed on the branch and
   unpushed; fix the criteria and run `/aia:handoff` again, which resumes there. Then review the pull request. Each
   boundary relationship needs a protocol and a specification reference; `/aia:verify` warns about missing ones
   (AIA-W010) as soon as a decision introduces them.
5. Approve it, even when you opened it: opening the pull request is no approval, and until you approve, `/aia:verify`
   reports AIA-W011. Your approval declares the hand-off. After the merge, the build publishes the engineering spec as an
   issue assigned to the engineer (see [how a spec reaches the engineer](engineer.md#how-a-spec-reaches-you)).

A handed-off element cannot go back to "not handed off" short of removal. When a decision removes one, its spec issue is
closed with a comment naming the ADR. When every internal component and flow is handed off or removed and no ticket on
the root map is open, close the map.

## I want to act for another role

You may assume every role, and you are the fallback for all of them.

1. **Approve on behalf of someone.** When an approver is missing, your approval satisfies every approval a decision
   needs, whether it is the engineer's or an expert's. Approve as
   [What an approval is](all-participants.md#what-an-approval-is) describes.
2. **Override.** Your approval overrides missing ones; use it knowingly, and say why in the comment.
3. **Know what enforcement changes.** With `review.approvals` set to `enforced`, a missing approval blocks the merge,
   and yours is the way past it. An approval also lapses when a later commit changes the approved ADR or a model
   fragment it names, and `/aia:verify` says whose approval to ask for again. It relies on the ruleset requiring the
   `aia-verify` check; `/aia:verify` adds a notice when it does not. With `ignore`, approvals play no part, and `/aia:verify` says so once.

You typically wear an expert hat as well, and you may approve your own decisions; set `review.lead_self_approval` to
`false` in `aia.json` to stop that.

## I want to run an instance alone or in a small team

This is guidance. When you are the only expert and the only engineer, name yourself on the roster for each discipline in use. Leave
`review.lead_self_approval` on, so approvals reduce to your own, and leave `review.approvals` at `notification`, or set
it to `ignore` when nobody else reviews. The workflow does not
change: you still grill, decide and hand off, and the record shows who held which hat.

## I want to hand over the lead architect role

1. Open a pull request that changes `roles.lead_architect` in `aia.json`, or run `/aia:bootstrap` and name the new lead
   architect on the bootstrap branch.
2. Have the outgoing or the incoming lead architect approve it; when approvals are enforced, both must. `/aia:verify`
   warns, or reports an error with enforcement, until they have.
3. After the merge, the incoming lead architect reviews the root map, the open deferrals and the unclaimed tickets.
   Nothing moves automatically: claimed issues stay with their claimants, and earlier deferrals and approvals stay valid.

If the outgoing lead architect cannot be reached, a repository administrator decides under the repository's own rules.
The role is a single login; a deputy is not part of the methodology.

## I want to follow the build

Each merge produces a build pull request that regenerates the outputs. You are notified of it. With auto-merge on, it
merges once its checks pass; review it when something looks wrong. Once it merges, a GitHub Release is created.

The build reports the `aia-verify` status of its pull request itself. The `aia-pr` check skips pull requests that
change only `docs/architecture/`, so it never runs there; see the warning in
[Common pitfalls](all-participants.md#common-pitfalls) for what that means for anyone else's pull request (#101).

## A first week

An example, with the library system the tooling ships as a fixture:

1. On Monday you run `/aia:bootstrap` in a clone of the library's repository, answer its questions, and merge the
   bootstrap pull request.
2. On Tuesday you run `/aia:discover` and chart the root map: lending, catalogue and membership as tickets, each with its
   discipline labels.
3. On Wednesday you grill the first ticket with the privacy expert, which resolves how a loan is recorded.
4. On Thursday a participant turns the resolution into a decision with `/aia:start`, and you approve its pull request.
5. By Friday the lending component has user stories, requirements and success criteria. You hand it off with
   `/aia:handoff`, and its engineer receives the spec issue after the merge.

## Good practice

- Name experts when you set up the instance, so each is on the roster the labels refer to.
- Label an open question `aia:after-handoff` only when it can be settled during engineering; any other open issue on
  an element blocks its hand-off.

## Common pitfalls

- Changing the version inside a decision's pull request. Use `/aia:version-bump`.
- Enforcing approvals before the roster has experts for the discipline labels in use, or without telling the
  experts: merges that lack their approvals are then blocked.
- Adding a topic ticket without the discipline labels that apply: no expert is asked, and the grilling proceeds without
  them.

## Related

[Reference](reference.md) for the skills, `aia.json` and branch names. Next: [Expert](expert.md).

> **Learn more** [skill specifications](../skills/) describe each skill exactly; [ADR-23](../adr/0023-instance-bootstrap-and-versioning.md) covers bootstrap and versioning,
> [ADR-12](../adr/0012-hand-off-readiness.md) hand-off readiness,
> [ADR-71](../adr/0071-experts-engineers-and-optional-approvals.md) the lead architect as fallback and
> [ADR-72](../adr/0072-the-lead-architect-changes-through-a-pull-request.md) the handover.
