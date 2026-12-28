# Lead architect

This page is for the lead architect. After reading it you can set up an instance, steer the work through its map, deal
with deferrals, change the architecture version and declare hand-offs. It assumes you have read [Concepts](concepts.md).
You also need the steps on the [Participant](participant.md) page, because you take part in decisions like anyone else.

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
   be listed by name), the default Ops team, Ops head and hotline, whether the build's pull requests open with
   auto-merge (on), whether reviews are enforced (off), and the branding (neutral, or your colours, font and logo).
3. Confirm. The skill writes `aia.json`, the empty model, the folders for ADRs, narrative, specs, views and branding,
   the workflow files that call the methodology's reusable workflows, the pinned plugin settings in
   `.claude/settings.json`, the issue forms, the labels, and an "Agent skills" section in `AGENTS.md` or `CLAUDE.md` with `docs/agents/*.md`, which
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

   Where your GitHub plan does not offer branch protection, these rules hold by convention and `aia-verify` runs as an
   advisory check.
6. Tell every participant to trust the folder and install the plugin once per clone:

   ```sh
   claude plugin install aia@aia --scope project
   ```

> **Note** running `/aia:bootstrap` again on an existing instance first asks whether to change configuration or to
> upgrade the methodology release. An upgrade moves three pins together: `methodology` in `aia.json`, the commit hash in
> every workflow file, and the marketplace reference in `.claude/settings.json`. It refuses a release older than the
> pinned one.

## I want to chart the work

1. Run `/aia:discover` and ask it to chart the root map. The map is an issue titled "Map: <system> architecture" with
   the destination "every component and flow ready for hand-off".
2. Add the questions you already know as tickets. Each ticket carries the taxonomy labels that apply; it needs none to
   begin with, because labels may result from the grilling.
3. Keep the map current as participants resolve tickets: each resolution adds a line to it, and new questions add
   tickets.
4. Triage issues that others open outside the map. New ones carry `needs-triage`. Attach each to the map, keep it on its
   own, or close it as `wontfix`. Discipline experts may triage issues for their discipline too.
5. Give a component or flow a sub-map only when its questions no longer fit on the root map.
6. Mark an open question that may be settled during engineering with `aia:after-handoff`, so it does not hold back
   hand-off.

## I want to approve a deferral

An error that a pull request introduces must be resolved or deferred. A deferral is an entry in `docs/deferrals.yml` with
the finding, a follow-up issue and a reason.

1. Review the pull request that adds or changes `docs/deferrals.yml`.
2. Check that the follow-up issue exists and that the reason is specific.
3. Approve only if the deferral is acceptable. Some errors cannot be deferred; see the [reference](reference.md#findings-and-severities).

A deferral that is no longer needed shows up as a warning; ask the author to remove the entry.

## I want to change the architecture version

1. Decide whether the change is major or minor.
2. Run `/aia:version-bump`. It asks which, creates the branch `aia/version-<major>.<minor>` from the latest `main`,
   changes `version` in `aia.json` and opens the pull request. It warns if you are not the lead architect.
3. Merge it. The next build releases under the new major.minor. Never change the version inside a decision's pull
   request: concurrent decisions would clash over it.

## I want to hand off a component or flow

1. Check that the element is stable: its open questions are settled or labelled `aia:after-handoff`, and its spec has
   user stories, requirements and success criteria.
2. Make sure its engineer is known as a GitHub login, and that the Ops team, Ops head and hotline are known, or covered
   by the defaults in `aia.json`. A flow may omit Operations.
3. Run `/aia:handoff` for the element. A flow is handed off with or after all its components, so name them together.
   The skill records the owners, sets the hand-off date and runs the readiness check, then opens the pull request.
4. Resolve the criteria the check reports as failing, then review the pull request.
5. Approve it. Your approval declares the hand-off. After the merge, the build publishes the engineering spec as an
   issue assigned to the engineer.

A handed-off element cannot go back to "not handed off" short of removal. When a decision removes one, its spec issue is
closed with a comment naming the ADR. When every internal component and flow is handed off or removed and no ticket on
the root map is open, close the map.

## I want to follow the build

Each merge produces a build pull request that regenerates the outputs. You are notified of it. With auto-merge on, it
merges once its checks pass; review it when something looks wrong. Once it merges, a GitHub Release is created.

## Good practice

- Name discipline experts when you set up the instance, so each is on the roster the labels refer to.
- Label an open question `aia:after-handoff` only when it can be settled during engineering; any other open issue on
  an element blocks its hand-off.

## Common pitfalls

> **Warning** do not edit anything under `docs/architecture/` by hand. A check rejects it, and the next build would
> overwrite it.

- Changing the version inside a decision's pull request. Use `/aia:version-bump`.
- Turning on `review.enforce` without telling the experts: merges that lack their approvals are then blocked.

## Related

[Reference](reference.md) for the skills, `aia.json` and branch names. Next: [Participant](participant.md).

> **Learn more** [skill specifications](../skills/) describe each skill exactly; [ADR-23](../adr/0023-instance-bootstrap-and-versioning.md) covers bootstrap and versioning,
> [ADR-12](../adr/0012-hand-off-readiness.md) hand-off readiness.
