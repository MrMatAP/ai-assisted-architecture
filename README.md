# MrMat :: AI-Assisted Architecture Methodology

This repository documents a reusable **methodology for designing the architecture of a large-scale system
collaboratively**, with AI help. The methodology is public, its "instantiation" for a specifc system is expected to be
private.

> **Status:** the methodology is built, but not yet released. The `aia` plugin, its tooling and the reusable workflows
> exist in this repository; the first release, the npm package and an end-to-end run on a test instance are still to
> come, so the installation steps in [Getting started](#getting-started) do not work yet.

## Goals and Artefacts

### Final Artefacts

Ultimately the results of what is being worked out with this methodology are:

* Architectural Documentation, written for humans in the form of [Arc42](https://arc42.org/documentation/). Part of
  this documentation includes at least two diagrams in the form of branded info-graphics fit to present to
  decision-makers. The first diagram is a high-level
  view of the system how it interacts with other systems (the Arc42 context view). The second diagram is a detailed,
  zoomed-in view of the internal systems architecture (the Arc42 building-block overview). Each Arc42 section combines
  a narrative with blocks generated from the model; see [ADR-13](docs/adr/0013-arc42-generated-and-narrative.md).

* Architecture as Code in the form of [Finos CALM](https://calm.finos.org)

* Detailed engineering specs, describing the requirements and success criteria for engineers to implement the
  system: one for each component, and one for each flow. Their sources are kept in git, and each is published as a
  GitHub issue when it is handed off to engineering. Every spec contains at least one user story for the functional
  requirement, technical requirements and their success criteria. A component spec gives the implementing engineer a
  perspective of how their component participates in the overall system: an excerpt of the internal systems
  architecture diagram with the component highlighted, the flows it participates in with its own steps highlighted,
  the flow requirements that fall to it, and a detailed description of its interfaces. A flow spec holds what no
  single component owns: the end-to-end acceptance criteria, budgets such as end-to-end latency, and failure
  handling, and it shows which component requirements satisfy each of its requirements. All engineering specs are
  labelled with the 'eng-spec' label as well as the component and flow labels they are for. See
  [ADR-6](docs/adr/0006-engineering-spec-sources.md).

### Intermediate Artefacts

There are a number of intermediate artefacts leading towards the final artefacts. These are:

* Wayfinder and Grilling issues, grouped by maps and labels by both humans and agents. In addition to the usual
  wayfinder and grilling labels, the issues have component and flow labels. It is expected that the component and flow
  labels are the result of the grilling, they are not required to be present on an issue from its creation. An issue
  closed by a decision is labelled with every component and flow its ADR names; issues closed without one need no
  such label.
* ADRs are the result of issue grilling, these are committed into the repository.

### Meaning of Labels

The model is the master of which components and flows exist, and labels follow it:

| Label                 | Groups issues about                                                         |
|-----------------------|-----------------------------------------------------------------------------|
| `component::<name>`   | a component: a CALM `system` node and every node it is `composed-of`        |
| `flow::<name>`        | a CALM flow and the elements its transitions touch                          |
| `external::<name>`    | an external system                                                          |
| `actor::<name>`       | an actor                                                                    |
| `discipline::<name>`  | a discipline on the instance's roster, such as compliance                   |
| `aia:on-issue`        | an issue grilled in comments rather than in the claimant's own session      |
| `aia:after-handoff`   | an open question that does not hold back hand-off, set by the lead architect |

An issue may carry several labels of each kind; an engineering spec issue normally concerns a single component. A
label is named after the slug of its element's name, and its description holds the element's unique id, so a label
follows its element through renames. Only discipline labels are stored on model elements, in `metadata.labels`;
The build derives and syncs all others from the model after every merge.

During Discovery any participant may create a *proposed* label for a component or flow that is not yet in the model,
so that issues can be grouped by it from the start. The build adopts it once a decision introduces the element. A label
whose element is removed is retired, never deleted. What remains to be worked out for a flow is an issue filter on its
label, or a GitHub Project grouped by labels. See [ADR-10](docs/adr/0010-labels-follow-the-model.md).

## Collaboration & Workflow

Several participants work together on the architecture of a large-scale system. Each brings their own expertise
(architecture, engineering, compliance, etc.) at varying levels of experience. All participants work in a single git
repository that holds the current state of the architecture, and in the issues of that repository. Its `main` branch
always holds a consistent architecture. Access to the repository is limited to the identified participants;
participants who only comment on issues are authorized separately. An instance may give several roles, or all of
them, to one person, for example in a proof of concept.

### Roles

* **Participant** is anyone taking part.
* The **lead architect** is accountable for the consistency of the whole architecture. They approve deferring a
  discrepancy, declare a component or flow ready for hand-off, and are notified of the build's pull requests.
* A **discipline expert**, such as for compliance or security, is consulted on every decision touching their
  discipline. Issues and model elements carry `discipline::<name>` labels, and the instance config maps each
  discipline to its experts.
* An **owner** takes over a component or flow at hand-off. The **engineering owner** builds and changes it and is
  assigned its engineering spec. The **runtime owner** operates it, and is recorded as an Ops team, an Ops head and a
  hotline, because segregation of duties may keep them off GitHub.
* Each issue and ADR also records its **author** (who opened the issue), who **claimed** it, and its **contributors**.

Until hand-off, a component or flow is owned by the discipline experts for its discipline labels, or by the lead
architect when it has none. These are its **approvers**; after hand-off, its engineering owner is. A decision needs
the approval of the approvers of every model element its ADR names, plus the experts for its issue's discipline
labels. `/aia:verify` requests these reviews and blocks a merge only when the instance enforces review. Who may merge
into `main` is managed outside the methodology. See [ADR-9](docs/adr/0009-roles-ownership-and-review.md).

### Ways to contribute

Every participant can contribute in either or both of two ways, and choose per topic:

* **Through issues.** Discussing in wayfinder and grilling issues, and reviewing pull requests in the GitHub web
  interface. This needs no local tooling.
* **Through git and Claude Code.** Running the `/aia:*` skills to work out a decision with AI assistance, propose it
  in a pull request, and preview the documentation locally.

### AI when writing, deterministic tools when building

AI assists while sources are written: during grilling, and in the skills that draft ADRs, CALM fragments, narrative
documentation and engineering specs. Every AI-drafted change reaches `main` through a reviewed pull request.

Building the final artefacts from the sources involves no AI. Templates and tooling render them, so building the same
sources twice produces the same result, and a change to the sources produces a small, reviewable change to the
outputs.

**Sources** are edited by participants, through pull requests:

* **ADRs** record *why* a decision was made. They are terse narratives written for agents to consume, drafted by AI
  from the resolution of a grilling issue and reviewed by humans. Each records the issue's author, the participant
  who claimed it, and the contributors who shaped the decision.
* **CALM fragments** record *what* the architecture is: its nodes, relationships and flows, one JSON file per model
  element in `docs/model/`.
* **Narrative documentation** is written for human readers, one file per Arc42 section in `docs/arc42/`. It covers
  what cannot be derived from the model, such as the goals, the solution strategy, quality goals and risks, and the
  explanatory prose around the generated blocks, which it may place with directives. AI drafts it from the ADRs and
  the model, in the same pull request as the decision it explains. Illustrations drawn by hand sit next to it in
  `docs/arc42/assets/`.
* **Views** in `docs/views/` select parts of the model for additional diagrams, rendered like the generated ones.
* **Engineering spec sources** hold one spec per component and one per flow in `docs/specs/`: only what cannot be
  derived, namely user stories, requirements with their success criteria, failure handling and notes. User stories
  are confirmed on the grilling issue before they are written down.
* **Branding** defines the colours, fonts, logos and icons applied to every generated graphic. It lives in
  `docs/brand/`.

ADRs and the model are tied together by unique ids. An ADR's front-matter lists the model elements it introduces,
changes or removes, and every structural change to the model (adding or removing a node, relationship, flow or
interface, or changing a relationship's type or protocol) needs an ADR in the same pull request. The model is
authoritative for what the architecture is; an ADR that disagrees with it is a discrepancy. See
[ADR-3](docs/adr/0003-adrs-reference-model-elements.md).

**Outputs** are written only by the build:

* the Arc42 documentation: each section's narrative with its generated blocks, such as the context and
  building-block diagrams, the runtime view of every flow, the deployment mapping and the index of ADRs
* the assembled CALM architecture
* generated diagrams, laid out with [ELK](https://github.com/kieler/elkjs) and rendered with the branding, including
  the excerpt of the architecture diagram for each engineering spec. They are meant to be shown to decision-makers.
* the rendered engineering specs

### Phases

The work runs in four phases. Each has its own rhythm, and all four run at the same time for different topics.

1. **Discovery** runs continuously, in issues. A root wayfinder map, charted by the lead architect, holds the open
   questions, and grilling works them out. Anyone can open an issue or comment on one; issues opened outside a map
   are triaged onto it. By default the claimant grills a question in their own Claude Code session and posts only
   the resolution. When they ask for it, the issue is labelled `aia:on-issue`, the grilling rounds are posted as
   comments, and the approvers of the components and flows it concerns and the experts for its disciplines are
   mentioned. Experts without GitHub take part through a facilitator, who posts their answers on their behalf.
   Discovery of a question ends when its resolution comment is recorded on the issue, following a fixed template.
   See [ADR-11](docs/adr/0011-discovery-with-maps-and-grilling.md).
2. **Decision** happens once per resolved issue, in a pull request. A participant using git and Claude Code turns the
   resolution into an ADR, together with the changes to CALM fragments, narrative documentation and engineering spec
   sources that it implies. Review by the approvers of the affected model elements and the experts for the issue's
   disciplines is the sign-off. Merging the pull request closes the issue.
3. **Publication** follows every merge to `main`. The build regenerates the outputs and proposes them in a pull
   request of its own; once that merges, a GitHub Release is created for the new architecture version and labels and
   engineering spec issues are brought in step. Before that, any participant using git can preview the complete
   documentation with their own contribution included, locally with `/aia:preview`; participants who contribute only
   through issues get a preview from a facilitator. See [ADR-8](docs/adr/0008-build-pipeline.md).
4. **Hand-off** happens once per component or flow, when its architecture is stable enough to implement. `/aia:handoff`
   opens a pull request that records its owners and runs the readiness check: a spec with user stories and
   requirements, satisfied flow requirements, no open issues or deferrals on it, specified interfaces and known
   owners. A flow is handed off with or after all of its components. The lead architect's approval declares the
   hand-off. After the merge, its rendered engineering spec is published as an issue labelled `eng-spec`, assigned to
   its engineering owner and linked to the source file and commit it was rendered from. See
   [ADR-12](docs/adr/0012-hand-off-readiness.md). Engineers discuss the spec on that issue and keep their
   own backlog in their own repositories. Later changes go through a new decision, and the build updates the
   published issue from its source.

### Skills

The plugin's skills are named `/aia:<skill>`. Each is specified in [`docs/skills/`](docs/skills/), and the rules they
all follow are in [ADR-24](docs/adr/0024-skill-catalogue.md). The build is CI, not a skill.

| Skill                                              | Run from        | What it does |
|----------------------------------------------------|-----------------|--------------|
| [`/aia:bootstrap`](docs/skills/bootstrap.md)       | any branch      | Sets up an instance, changes its configuration or upgrades its methodology release through a guided interview: writes `aia.json`, the folders, the workflow stubs, the pinned plugin settings and the labels, and offers a baseline issue for an existing system. |
| [`/aia:discover`](docs/skills/discover.md)         | any branch      | Charts a map, or takes a named or the next frontier ticket, claims it and grills it to a resolution, locally by default or on the issue when asked. |
| [`/aia:start`](docs/skills/start.md)               | any branch      | Takes a resolved issue, updates the local `main`, creates the branch `aia/<issue>-<slug>` and drafts the ADR and the changes to the other sources from the resolution. Cleans up local branches whose pull request has merged. |
| [`/aia:catchup`](docs/skills/catchup.md)           | an issue branch | Merges the latest `main` into the branch (never rebases), then runs `/aia:verify` on the result so the participant can resolve any discrepancies introduced. |
| [`/aia:verify`](docs/skills/verify.md)             | any branch      | Checks the architecture for consistency and reports findings as errors, warnings or AI advice. Each error the change introduces must be resolved or deferred before the change is merged. |
| [`/aia:preview`](docs/skills/preview.md)           | any branch      | Renders the complete documentation as it stands on the current branch into `build/preview`, which git ignores, stamped as a preview. It uses the same tooling as the build. |
| [`/aia:merge`](docs/skills/merge.md)               | an issue branch | Merges the latest `main` into the branch and runs `/aia:verify` on the result, then raises a pull request that closes the issue, or updates it. The pull request is squash-merged into one commit `ADR-n: <title>`. |
| [`/aia:fix`](docs/skills/fix.md)                   | any branch      | Starts a small fix without an issue on a branch `aia/fix-<slug>`; `/aia:merge` then raises its pull request. |
| [`/aia:handoff`](docs/skills/handoff.md)           | any branch      | Opens a hand-off pull request for one or more components and flows: records their owners and runs the readiness check. After the merge, the build publishes their `eng-spec` issues. |
| [`/aia:version-bump`](docs/skills/version-bump.md) | any branch      | For the lead architect: bumps the architecture version's major or minor in `aia.json` and opens the pull request for it. |
| [`/aia:feedback`](docs/skills/feedback.md)         | any branch      | Drafts a question or proposal about the methodology in generic terms, checks it for the instance's names, and files it only after confirmation. See [ADR-25](docs/adr/0025-feedback-from-private-instances.md). |

### An issue's way through the workflow

1. Someone opens an issue, or picks one from a wayfinder map. Participants discuss it until its resolution is
   recorded (Discovery).
2. A participant runs `/aia:start` for the resolved issue and, with AI assistance, drafts the ADR and the changes to the
   other sources. They can run `/aia:verify` for a consistency report, and `/aia:preview` to see the complete
   documentation with their changes, at any time.
3. When others have merged into `main` in the meantime, the participant runs `/aia:catchup` and resolves any
   discrepancies it reports.
4. The participant runs `/aia:merge` to raise the pull request (Decision). Reviewers comment in the web interface, and
   the participant runs `/aia:merge` again to update the pull request with their changes.
5. Merging the pull request closes the issue and deletes the branch. The participant's next `/aia:start` cleans up
   their local copy of it.
6. CI runs the build, which raises a pull request with the regenerated outputs (Publication).

Small fixes that change nothing structural, such as a description, a label or metadata, may skip the issue and the
ADR: `/aia:fix` starts them, and they go straight to a reviewed pull request. `/aia:verify` sends any pull request with
a structural change back through the full workflow.

`/aia:verify` checks the whole architecture, but only errors that a pull request introduces block it. Deterministic
checks yield errors and warnings; AI judgements, such as whether an ADR's prose matches the model, are advice and
never block. They come from the participant's own session, and in CI only when the instance turns them on. An error
may be deferred to a follow-up issue by an entry in `docs/deferrals.yml`, which the lead architect approves; errors
that would break the build cannot be deferred. See [ADR-7](docs/adr/0007-what-aia-verify-checks.md).

### Avoiding merge conflicts

The architecture is committed to the repository, but many participants change it at once. Merge conflicts happen when
two branches change the same lines, so the repository is laid out so that every file has a single writer, or two
contributions never touch the same lines.

1. **Participants edit sources; only the build writes outputs.** On issue branches, participants change only the
   sources. `/aia:preview` builds into a directory ignored by git. After each merge, CI regenerates the outputs in
   `docs/architecture/` and proposes them to `main` in a pull request of its own. The outputs stay committed and
   browsable, but they have one writer and cannot conflict. A CI check rejects any pull request that edits them by
   hand.
2. **One small file per thing.** Each ADR is its own file, and the CALM model is kept as one fragment per node,
   relationship or flow rather than a single large document. Tooling assembles the fragments into the full CALM
   architecture in `docs/architecture/calm/architecture.json`. Two participants adding different nodes therefore add
   different files. See [ADR-5](docs/adr/0005-model-fragments-and-instance-without-code.md).
3. **ADR identifiers cannot collide.** Sequential numbers break when two branches both create the next number, so an
   ADR is identified by the issue it resolves: `ADR-42`, in `docs/adr/0042-<slug>.md`. Its status is derived, never
   stored, and any index of ADRs is generated, never maintained by hand. See
   [ADR-4](docs/adr/0004-adr-identity-and-lifecycle.md).
4. **Accepted ADRs are immutable.** A change of mind is a new ADR that supersedes the old one, so existing files are
   not edited.
5. **Generation is deterministic.** Outputs are produced with sorted keys, a stable order and a formatter, so
   regenerating unchanged sources produces no diff.
6. **Branches are verified up to date before merging.** Branch protection requires a pull request to contain the
   latest `main`, and `/aia:verify` runs in CI as a required check. This catches what git cannot: two changes that are
   each consistent on their own but contradict each other once combined. It also means consistency does not rely on
   participants remembering to run the skills. Where the repository's GitHub plan does not offer branch protection,
   these rules hold by convention and `/aia:verify` runs as an advisory check. Branches take `main` by merge, never by
   rebase, so nobody force-pushes, and each pull request reaches `main` as a single squash commit. The skills name
   every branch; see [ADR-14](docs/adr/0014-issue-branch-mechanics.md).
7. **Branches are short-lived.** One branch per issue, merged and ended, keeps the distance from `main` small, which
   keeps both textual conflicts and discrepancies small.

## Tooling

An instance of the methodology holds no tooling code: only its sources, its outputs, a config file and thin workflow
files. The methodology repository provides everything else, released together under one `vX.Y.Z` tag:

* **A tooling package** with the `aia` command line (`assemble`, `verify`, `render` and `sync`), depending on a
  pinned CALM CLI.
* **Reusable GitHub workflows** for pull requests (verification), for `main` (the build, release and sync) and for
  issue notifications, which the instance calls from short workflow files.
* **The plugin** holding the `/aia:*` skills, which run the tooling at the pinned version.

The instance config, `aia.json` at the instance's root, holds the architecture version's major.minor as `version`,
pins the methodology release as `methodology`, and holds the path to the
branding, the lead architect and the discipline roster, defaults for runtime owners, whether the build's pull
requests open with auto-merge (on by default), whether review is enforced (off by default), and where methodology
issues go (`feedback.repository`, the methodology repository by default). The methodology
ships a neutral default brand.

### Versioning

An instance's architecture is versioned `major.minor.micro`, and GitHub Releases `vX.Y.Z` on `main` are the source
of truth. The lead architect sets major.minor in `aia.json` in a pull request of its own; micro is the run number of
the build workflow. The build writes the version into the outputs, and once its pull request merges it creates a
release whose generated notes list the decisions merged since the last one. Local previews are stamped
`<major>.<minor>.dev0`. See
[ADR-23](docs/adr/0023-instance-bootstrap-and-versioning.md).

## Getting started

The skills come as the `aia` plugin from this repository's marketplace. To set up a new instance, the lead architect
installs the plugin for their user, pinned to a release, and runs `/aia:bootstrap` in a clone of the instance's
repository:

```sh
claude plugin install aia --marketplace MrMatAP/ai-assisted-architecture#vX.Y.Z
```

`/aia:bootstrap` writes `.claude/settings.json`, which pins the marketplace to the instance's methodology release.
Every participant then trusts the folder and installs the plugin once per clone:

```sh
claude plugin install aia@aia --scope project
```

See [ADR-24](docs/adr/0024-skill-catalogue.md) and the [skill specifications](docs/skills/).

## Repository layout

| Path                              | Holds                                                                              |
|-----------------------------------|------------------------------------------------------------------------------------|
| `docs/`                           | the methodology: ADRs and skill specifications                                     |
| `.claude-plugin/marketplace.json` | the marketplace, listing the one plugin `aia`                                      |
| `plugins/aia/`                    | the plugin: its manifest, skills and the launcher `scripts/aia.mjs`                |
| `packages/aia/`                   | the tooling package `@mrmatap/aia` with the `aia` command line                     |
| `.github/workflows/build.yml`     | build, test, validate and release; versions as in [ADR-23](docs/adr/0023-instance-bootstrap-and-versioning.md) |
| `.github/workflows/aia-*.yml`     | the reusable workflows instances call: `aia-pr` (verify), `aia-main` (build, release, sync), `aia-notify` (mentions) |
| `packages/aia/templates/`         | what `aia bootstrap` writes into an instance: workflow stubs, issue form, agent docs |

`npm install && npm test` runs every test. To try the plugin against a local checkout of the tooling, set
`AIA_TOOLING_PATH` to `packages/aia`; the launcher then runs it instead of the released package.

## Open questions

The open questions are tracked on the wayfinder map for this methodology in this repository's issues.
