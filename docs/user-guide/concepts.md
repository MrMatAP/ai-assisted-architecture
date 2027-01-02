# Concepts

This page is for every reader. It explains all the ideas the role pages build on, so read it once, in full, before
any other page.

This page covers:

- the workflow at a glance, with an end-to-end example
- the roles, and who approves what
- what an instance holds: its sources and its outputs, the three folders they live in, and who makes each
- the twelve Arc42 chapters, and how your narrative and the generated blocks combine
- where AI writes and where deterministic tools build
- components, flows and labels
- the four phases a question passes through
- engineering specs
- how consistency is checked
- how conflicts between people working at the same time are avoided
- versions and skills

## The workflow at a glance

![Flow diagram of the four phases, Discovery, Decision, Publication and Hand-off: the aia skills that move a ticket from open to claimed, resolved and closed; three kinds of pull request, the decision, build and hand-off pull requests, each in its own colour and all merging into main; and every merge except a build pull request starting the build](assets/workflow.svg)

Every question of the architecture passes through the following four phases in order, but different questions can run
through these phases concurrently.

1. **Discovery** works out open questions for the overall architecture. The lead architect charts them in an initial
   *map* of *tickets*. Maps and tickets are GitHub issues with different labels in the *instance* repository. A
   participant claims a ticket and is grilled on it with `/aia:discover` until the answer is clear. The result is the
   ticket's *resolution comment*.
2. **Decision** turns a resolved ticket into a reviewed change. `/aia:start` drafts an architecture decision record
   (ADR) and the changes it implies to the model, narrative and spec sources, on a dedicated branch. `/aia:merge` raises
   a *decision pull request*, and the approvers review it. Unless the instance ignores approvals, reviews are requested;
   an instance can also block merging it into `main` until its approvers approve, with `review.approvals` set to
   `enforced` in the instance configuration. Once merged, the decision is part of the architecture on `main` and the
   ticket is closed.
3. **Publication** follows every merge of a pull request into `main` other than a *build pull request*, the one the
   build raises itself. The build regenerates the documentation and diagrams into `generated`, the assembled
   [FINOS CALM](https://calm.finos.org) model from the sources into `generated/calm/architecture.json` and the
   rendered engineering specs into `generated/specs`. It then raises a build pull request to merge the artefacts
   it generated into `main`.
4. **Hand-off** gives a stable component or flow to the people who build and run it. The lead architect runs
   `/aia:handoff`. Once its pull request merges, the build renders the engineering spec from its source in
   `drafted/specs/`; once the build pull request merges too, it publishes the spec as an issue labelled `eng-spec`,
   assigned to the engineer.

An end-to-end example:

- **Discovery:** The lead architect charts the root map with `/aia:discover` and adds the ticket "How are orders
  paid?" and labels it `discipline::security`. A participant claims it and is grilled with `/aia:discover`. The
  resolution comment records that card payments are authorised before an order is accepted, by a new Payments
  component.
- **Decision:** The participant runs `/aia:start`, which drafts the ADR, the Payments FINOS CALM model fragment, its
  placeholder spec source and the architectural narrative the decision touches; they accept, edit or skip each file.
  `/aia:merge` raises the decision pull request. The approvers of the pull request are the configured experts mapped to
  the security discipline because the ticket that originated it had the `discipline::security` label assigned, and
  the lead architect because the introduced component has no discipline label assigned yet.
- **Publication:** After the merge, the build redraws the building-block diagram with Payments, adds Payments to the
  documentation and proposes the outputs in a build pull request. Once that merges, the build creates the release and
  the `component::payments` label.
- **Hand-off:** Once Payments' questions are resolved and its spec source has user stories, requirements and success
  criteria, the lead architect runs `/aia:handoff` and names its engineer. After the merge, the
  build publishes the engineering spec as an issue assigned to that engineer.

## Roles

This methodology declares several roles. They may be distributed or assigned to a single person depending on the size
of the team applying it.

- A **participant** is the umbrella role for anyone who takes part in the end-to-end design of the architecture.
- The **lead architect** is accountable for the consistency of the whole architecture. They spin up and lead the effort,
  take part in defining the topics to be grilled, approve deferring any discrepancies and declare components or flows
  ready for hand-off. The lead architect is the fallback for every other role and may assume all of them, typically
  wearing an expert hat as well.
- An **expert**, for example for compliance, security or operations, is grilled on the topics the lead architect defines
  for their discipline. Experts may raise additional topics that arise when they are grilled. The lead architect
  configures a mapping between disciplines and experts, which are then carried by issues and model elements in the form
  of a `discipline::<name>` label. This explicitly includes the operations discipline, who are experts for their own
  subject area.
- An expert may have no GitHub account; a **facilitator** then relays questions and posts the answers on
  their behalf, stating who answered.
- An **engineer** builds and changes a component or flow, and its engineering spec is assigned to them at hand-off. A
  flow's engineer is responsible for its end-to-end verification and coordinates the engineers of its components.
- The people who operate a component are recorded as its **runtime contacts** in engineering spec: an Ops
  team, an Ops head and a hotline. Segregation of duties (SoD) rules may keep them off the repository.
- A **project manager** gets the engineering specs implemented and monitors progress.

Each issue and ADR also records its **author** (who opened the issue), who **claimed** it, and its **contributors**.

### Approvals

The lead architect chooses how approvals are managed, with `review.approvals` in the instance configuration. With
`notification`, the default, approvers are asked and a missing approval is a warning that never blocks a merge. With
`enforced`, a missing approval is an error of the check and blocks the merge. With `ignore`, no approval is sought or
checked, for an instance that relies on other review habits. Who is asked to approve
depends on the individuals configured as experts for the discipline the decision is labeled with. 

Approvals on engineering specs for components or flows that have been handed off are by the engineer the spec has been
handed off to. The lead architect can always approve on behalf of anyone or as an override. The reason for this is
practical: engineers are rarely known until the whole architecture has settled, so ownership cannot rest on the people who will build and run a component.

An approval is given by approving a pull request review, or a comment whose first line starts with `**Approved**`.

## An Instance

An **instance** is a git repository that designs one system's architecture with this methodology. Its `main` branch
always holds a consistent architecture and its issues contain the map and tickets with questions to be worked out.
Access to the repository is granted using GitHubs own mechanisms, further constraints on each participants role is
configured by the lead architect in the instance configuration.

An instance holds **sources**, which people change, and **outputs**, which only the build writes. It also holds an
**instance configuration** `aia.json` at its root. All tooling is provided by the methodology repository and pinned to
a specific version in the instance configuration.

> **IMPORTANT**:
> Participants contributing to the architecture via an agent and the skills provided by the methodology repository
> require a node interpreter accessible to their agent.
> Participants without access to an agent or git may contribute via issue comments.

## The three folders

An instance keeps its files in three folders, by who writes them (ADR-106):

| **Folder**   | **Who writes it**                                           | **Holds**                                                                                          |
|--------------|-------------------------------------------------------------|----------------------------------------------------------------------------------------------------|
| `src/`       | you; a skill only proposes a change, which you confirm      | the narrative `src/architecture/NN-<slug>.md` and its `assets/`, `src/brand/`, `src/deferrals.yml` |
| `drafted/`   | the skills, from decisions; you may correct what they draft | ADRs, model fragments, engineering spec sources, views and Contract Proposals                      |
| `generated/` | the build only                                              | the rendered documentation, the assembled CALM architecture, the diagrams and the specs            |

`src/` and `drafted/` are both sources, changed through pull requests and checked alike. Editing `generated/` by hand
is an error that cannot be deferred. `aia.json`, `GLOSSARY.md` and `AGENTS.md` stay at the root of the repository, where their conventions expect them.

## Sources

Sources are changed only through pull requests.

- **ADRs** (architecture decision records) record *why* a decision was made. Each is a terse narrative written for
  agents to consume, drafted by AI from the resolution of an issue and reviewed by people. An ADR is identified by the
  issue it resolves, so `ADR-42` lives in `drafted/adr/0042-<slug>.md`, and it records the issue's author, who claimed
  it and who contributed. Once merged, an ADR is never edited: a change of mind is a new ADR that *supersedes* the old
  one. An ADR has no stored status; whether it is superseded is derived from the later ADRs.
- **The model** records *what* the architecture is now, in the [FINOS CALM](https://calm.finos.org) format. It holds
  *nodes* (systems, services, databases and so on), *relationships* between them, *flows* that describe business
  sequences, and *interfaces*. Together these are *model elements*, each with a unique id. The model is kept as one
  small JSON file per element in `drafted/model/`, and tooling assembles them into one architecture. The model is
  authoritative for what the architecture is: an ADR that disagrees with it is a *discrepancy*.
- **Narrative documentation** is the human-readable [Arc42](https://arc42.org/documentation/) documentation, one file per
  chapter in `src/architecture/`. It covers what the model cannot say: goals, solution strategy, quality goals, risks,
  and the prose around generated diagrams. You write it; `/aia:start` may propose changes with a decision, and you
  confirm each file. See [The Arc42 documentation](#the-arc42-documentation).
- **Deferrals** in `src/deferrals.yml` record the errors deferred to a follow-up issue, each with its reason.
- **Views** in `drafted/views/` select parts of the model for extra diagrams.
- **Contract Proposals** in `drafted/contracts/<provider-id>/` are the architecture's draft of each contract between
  components, as an OpenAPI, AsyncAPI or prose document that a relationship names in `metadata.specification`. The
  grilling settles each contract's protocol, owner and format. A proposal is handed to the engineer, who may depart
  from it when realizing it. When the implemented contract is published, its URL goes in `metadata.realization`, the
  *Contract Realization*. An external system that already publishes its contract needs only the realization
  (ADR-161, ADR-165).
- **Engineering spec sources** in `drafted/specs/` hold one spec per component and one per flow: only what cannot be
  derived, namely user stories, requirements with success criteria, failure handling and notes.
- **Branding** in `src/brand/`, or the folder `brand` names in `aia.json`, defines the colours, fonts, logos and icons
  of every generated graphic.

ADRs and the model are tied by ids. An ADR lists the model elements it introduces, changes or removes. Every
structural change to the model (adding or removing a node, relationship, flow or interface, or changing a
relationship's type or protocol) needs an ADR in the same pull request.

## Outputs

Outputs are written only by the build, without AI, from the sources. Building the same sources twice gives the same
result. They are committed under `generated/`, so they stay browsable:

- the Arc42 documentation, each chapter's narrative with its generated blocks (see
  [The Arc42 documentation](#the-arc42-documentation))
- the assembled CALM architecture
- the generated diagrams, branded and meant to be shown to decision-makers
- the rendered engineering specs

The context diagram shows how the system interacts with other systems. The building-block diagram zooms into the
internal systems.

## The Arc42 documentation

[Arc42](https://arc42.org) is a template for architecture documentation in twelve chapters. An instance holds one
file per chapter, `src/architecture/NN-<slug>.md`, and the build renders each into `generated/architecture/` with its
generated blocks. Each chapter is *narrative-led* or *generated-led*: it says whether your prose or the generated blocks
carry the chapter (ADR-13's Mode, ADR-106).

- **Narrative-led** chapters are mainly your prose. The build may add a short block from the model, the ADRs or the
  spec sources. Until you write the chapter's narrative, it shows *Not yet written*. `/aia:verify` lists such chapters
  on one information line while they are empty on `main`, and warns when a pull request empties one.
- **Generated-led** chapters are mainly generated from the model, the ADRs and the glossary. With no prose, the chapter
  shows its blocks alone, with no *Not yet written* marker and no warning.

| **Chapter**                  | **Lead**  | **Your narrative says**                                           | **The build generates**                                           |
|------------------------------|-----------|-------------------------------------------------------------------|-------------------------------------------------------------------|
| 1. Introduction and Goals    | narrative | the task, the top quality goals and the stakeholders              | nothing                                                           |
| 2. Constraints               | narrative | what the architecture must respect: rules, standards, conventions | the architecture-wide controls of the model                       |
| 3. Context and Scope         | generated | optional: what the context diagram leaves out                     | the context diagram and the table of partners                     |
| 4. Solution Strategy         | narrative | the fundamental choices and why, naming the ADRs behind them      | a link to each ADR the narrative names                            |
| 5. Building Block View       | generated | optional: how to read the decomposition                           | the building-block diagram, the black-box table and the contracts |
| 6. Runtime View              | generated | optional: which flows matter most                                 | a diagram and the steps of every flow                             |
| 7. Deployment View           | generated | optional: the environments and their reasons                      | the deployment diagram and table                                  |
| 8. Crosscutting Concepts     | narrative | the concepts that span components, such as security or logging    | the controls and discipline labels of the elements                |
| 9. Architecture Decisions    | generated | optional: how decisions are made here                             | the index of ADRs                                                 |
| 10. Quality Requirements     | narrative | the quality tree and what each goal means                         | the flow requirements with a measure of success                   |
| 11. Risks and Technical Debt | narrative | the known risks and debts, and what is done about them            | the deferred findings                                             |
| 12. Glossary                 | generated | optional: an introduction                                         | the terms of `GLOSSARY.md`                                        |

In a chapter, the build renders your narrative as written and adds its blocks after it, or where a directive such as
`<!-- aia:context-diagram -->` places them. For example, a §3 file with one paragraph on what the context leaves out,
followed by `<!-- aia:context-diagram -->`, renders that paragraph above the diagram and the table of partners after
it. A new instance starts with every file holding the Arc42 prompts as comments, which are not narrative. How to write
a chapter is a task on [All participants](all-participants.md#i-want-to-write-narrative).

> **Learn more** [ADR-13](../adr/0013-arc42-generated-and-narrative.md) describes the Arc42 sources and their blocks,
> [ADR-106](../adr/0106-sources-drafts-and-outputs-in-three-folders-and-narrative-only-where-it-leads.md) the three
> folders and which chapters need narrative.

## What is made, by whom, and where

Each phase leaves artefacts behind, in the repository or on GitHub. This table lists where each lives, who makes it,
when, and who may change it.

| **Artefact**                                                                                             | **Where**                                                               | **Made by**                                                              | **When**                                                                     | **Who changes it**                                                                         |
|----------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------|--------------------------------------------------------------------------|------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------|
| ***Set-up***                                                                                             |                                                                         |                                                                          |                                                                              |                                                                                            |
| The repository                                                                                           | GitHub                                                                  | the lead architect, by hand; `/aia:bootstrap` never creates repositories | once                                                                         | the lead architect                                                                         |
| Instance config, workflow stubs, folder skeleton with the Arc42 prompts as comments, labels, issue forms | `aia.json`, `GLOSSARY.md`, `AGENTS.md`, `.aia/agents/`, `.github/`, `src/`, `drafted/`, labels on GitHub | `/aia:bootstrap`, on `aia/bootstrap` or the current branch               | at set-up, and at each reconfiguration or upgrade                            | the lead architect, through `/aia:bootstrap`; the version through `/aia:version-bump`      |
| Baseline issue, for an existing system                                                                   | a GitHub issue                                                          | `/aia:bootstrap`, when you accept its offer                              | at set-up                                                                    | worked through Discovery like any ticket                                                   |
| ***Discovery***                                                                                          |                                                                         |                                                                          |                                                                              |                                                                                            |
| Root map and tickets                                                                                     | GitHub issues labelled `wayfinder:*`                                    | the lead architect, with `/aia:discover`; anyone may open an issue       | throughout Discovery                                                         | the lead architect, or the experts for an issue's discipline, triage new issues onto a map |
| Grilling notes                                                                                           | `build/grilling/<issue>.md`, ignored by git                             | `/aia:discover`                                                          | while grilling locally                                                       | emptied or deleted at resolution                                                           |
| Resolution comment                                                                                       | on the ticket                                                           | `/aia:discover`                                                          | at resolution                                                                | confirmed by the approvers and experts concerned                                           |
| ***Decision***                                                                                           |                                                                         |                                                                          |                                                                              |                                                                                            |
| Issue branch and pull request                                                                            | `aia/<issue>-<slug>`                                                    | `/aia:start`, then `/aia:merge`                                          | once per resolved ticket                                                     | the participant who claimed the ticket                                                     |
| ADR, model fragments, narrative, spec sources, views                                                     | `drafted/adr/`, `drafted/model/`, `src/architecture/`, `drafted/specs/`, `drafted/views/` | drafted by `/aia:start`, each file confirmed by you                      | with each decision                                                           | people, through pull requests only; a merged ADR is never edited                           |
| Local preview                                                                                            | `build/preview/`, ignored by git                                        | `/aia:preview`                                                           | on request                                                                   | rendered again by the next `/aia:preview`                                                  |
| ***Publication***                                                                                        |                                                                         |                                                                          |                                                                              |                                                                                            |
| Build branch and pull request                                                                            | `integration/<timestamp>`, titled `Build vX.Y.Z`                        | the build                                                                | after every merge to `main` other than a build pull request                  | nobody                                                                                     |
| Outputs                                                                                                  | `generated/`                                                    | the build                                                                | in each build pull request                                                   | nobody: editing them by hand is an error that cannot be deferred                           |
| Release `vX.Y.Z` and synced labels                                                                       | GitHub                                                                  | the build                                                                | after the build pull request merges                                          | the build; anyone may add a proposed label during Discovery                                |
| ***Hand-off***                                                                                           |                                                                         |                                                                          |                                                                              |                                                                                            |
| Hand-off pull request                                                                                    | `aia/handoff-<first-id>`                                                | `/aia:handoff`, run by the lead architect                                | once per component or flow                                                   | reviewed by the approvers; the lead architect's approval declares the hand-off             |
| Engineering spec issue                                                                                   | a GitHub issue labelled `eng-spec`                                      | the build                                                                | after the hand-off's build pull request merges, then in step with its source | nobody by hand: change its spec source; its engineer may challenge it                      |

## AI when writing, deterministic tools when building

AI assists while sources are written: when a question is worked out, and when ADRs, model changes, narrative and spec
sources are drafted. Every AI-drafted change reaches `main` through a reviewed pull request. Building the outputs
involves no AI, so a change to the sources produces a small, reviewable change to the outputs.

## Components, flows and labels

A **component** is a part of the system with its own boundary, made up of one or more internal model elements. A
**flow** is a sequence of interactions between model elements that achieves something for the business. Everything
outside the system is an **external system** or an **actor**.

The model decides which components and flows exist, and GitHub labels follow it:

| **Label**             | **Groups issues about**                                                |
|-----------------------|------------------------------------------------------------------------|
| `component::<name>`   | a component and every node it is made up of                            |
| `flow::<name>`        | a flow and the elements its steps touch                                |
| `external::<name>`    | an external system                                                     |
| `actor::<name>`       | an actor                                                               |
| `discipline::<name>`  | a discipline, such as compliance                                       |
| `aia:on-issue`        | an issue worked out in comments rather than in a participant's session |
| `aia:after-handoff`   | an open question that does not hold back hand-off                      |

An issue can carry several labels of each kind. A label is named after its element's name, and its description holds the
element's unique id, so it follows its element through renames. During Discovery anyone may create a *proposed* label
for a component or flow that is not yet in the model, so issues can be grouped from the start; the build adopts it when
a decision introduces the element. A label whose element is removed is *retired*, never deleted. Only discipline labels
are stored on model elements; the build derives and syncs the others after every merge.

## Phases

### Discovery

Discovery runs continuously, in issues. The lead architect charts a **root map**, a list of the open questions
with the destination "every component and flow ready for hand-off". Each item on the map is a *ticket*, an issue; a
ticket that depends on another waits until that one is resolved. Anyone can open an issue or comment on one; issues
opened outside the map are triaged onto it. A large component or flow may get its own sub-map.

A question is worked out by **grilling**: an agent interviews the person who claimed the issue, in numbered rounds, each
question with a recommended answer, until they reach a shared understanding. A participant with access to the git
repository that holds the architecture and to an agent is grilled that way, and only the result is posted. A participant
without it is grilled on the issue, with a facilitator's help. The participant who claimed the issue can also ask for the
grilling to happen on the issue. It then gets the label `aia:on-issue`, the rounds are posted as comments, and the
approvers and experts concerned are mentioned and can answer.

Discovery of a question ends when its **resolution comment** is recorded on the issue. It follows a fixed template: the
decision with reasons, the model elements it concerns, user stories, the alternatives rejected, follow-up issues and
contributors. The approvers and experts concerned confirm it with a thumbs-up or a reply.

### Decision

Decision happens once per resolved issue, in a pull request. A participant uses an agent to turn the resolution into
an ADR together with the changes to the model, narrative and engineering spec sources it implies. They check the result
for consistency and preview the documentation, merge in what others changed meanwhile, and raise the pull request.
Review by the approvers and the experts is the sign-off. Merging closes the issue.

Each decision lives on its own short-lived **issue branch**, named after the issue, such as `aia/42-card-payments`.
Small fixes that change nothing structural, such as a description or a label, may skip the issue and the ADR; they go
on a fix branch and straight to a reviewed pull request.

### Publication

After every merge, the build regenerates the outputs and proposes them to `main` in a pull request of its own, the
**build pull request**. When that merges, a GitHub Release is created for the new architecture version, and labels and
engineering spec issues are brought in step. Before that, anyone using git can preview the complete documentation with
their contribution included. Participants who contribute only through issues get a preview from a facilitator.

### Hand-off

Hand-off happens once per component or flow, when its architecture is stable enough to implement. A hand-off pull
request records its engineer and its runtime contacts, and a deterministic **readiness check** must pass:

1. The spec has at least one user story and one requirement, and every requirement has a success criterion.
2. Every flow requirement that falls to it is satisfied.
3. No open issue carries its label, except issues the lead architect has labelled `aia:after-handoff`.
4. No deferral concerns it.
5. Every interface at its boundary has a protocol and a specification reference that resolves to its Contract Proposal.
6. Its engineer is a known GitHub login, and a component has an Ops team, Ops head and hotline.
7. For a flow, every internal component it touches is handed off already or in the same pull request.

The check decides whether an element *can* be handed off; the lead architect's approval decides that it *should* be now,
and declares the hand-off. After the merge, the build publishes the rendered engineering spec as an issue labelled
`eng-spec`, assigned to the engineer and linked to the source and commit it was rendered from. Later changes go through
a new decision, approved by the engineer, and the build updates the issue.

## Engineering specs

An engineering spec describes what engineers must build for one component or one flow.

- A **component spec** shows the engineer how the component takes part in the whole system: an excerpt of the
  building-block diagram with the component highlighted, the flows it takes part in with its own steps highlighted, the
  flow requirements that fall to it, and a detailed description of its interfaces. It holds at least one user story,
  technical requirements and their success criteria.
- A **flow spec** holds what no single component owns: the end-to-end acceptance criteria, budgets such as end-to-end
  latency, and failure handling. It shows which component requirements satisfy each of its requirements.

A **user story** is a need of a user that the element must meet; it is confirmed on the issue it came from before it is
written down. A **requirement** is a statement the element must fulfil, with the **success criteria** that show it does.
Every spec issue carries the label `eng-spec` and the labels of its component and flows.

## Checking consistency

`/aia:verify` checks the whole architecture and reports **findings**, each with a stable code and a severity:

- An **error** is deterministic and must be resolved or deferred before the change is merged. Only errors that the
  pull request introduces block it.
- A **warning** is deterministic and never blocks.
- **Advice** is an AI judgement, such as whether an ADR's prose matches the model. It never blocks.

Advice has two sources. `AIA-A001` compares the change with the model and with the ADRs it comes from; it runs in the
session of a participant who runs `/aia:verify`, and in CI when `verify.ai_advice_in_ci` is on. `AIA-A002` is the
**narrative review** and runs only in a participant's session, not yet in CI (see below): `/aia:verify` has the
narrative reviewer check the narrative files the branch changes, whoever wrote them, and `/aia:catchup` the narrative
files its merge of `main` changes. The reviewer checks them against the methodology's narrative style, which the skill passes to it, and
the current ADRs, model and glossary. Each of its findings carries a **review rating**, which is not a severity:

- **Critical** means a wrong or untraceable claim, a superseded ADR used as a source, or a page that cannot be
  understood.
- **Warning** means a misused glossary term, or an inconsistency of structure or voice.
- **Suggestion** means better wording, a better example or content worth adding.

CI does not run the narrative review yet, because that needs settings, such as which model and endpoint to use, that the
methodology cannot test today. This is an open gap. Its `AIA-A001` advice may still compare narrative with the model. A
pull request that changes narrative therefore has no `AIA-A002` advice unless a reviewer runs `/aia:verify` on its
branch; see
[All participants](all-participants.md#i-want-to-review-a-pull-request-that-has-no-ai-advice).

An error may be **deferred** to a follow-up issue by an entry in `src/deferrals.yml`, which the lead architect
approves. Some errors cannot be deferred; the [reference](reference.md#findings-and-severities) names them. The same check runs as a required check in CI, so
consistency does not depend on people remembering to run it.

## Avoiding conflicts

Many people change the architecture at the same time. A merge conflict happens when two branches change the same lines,
so the repository is laid out so that every file has a single writer, or two contributions never touch the same lines:

1. People edit sources; only the build writes outputs. A check rejects a pull request that edits outputs by hand.
2. Each ADR and each model element is its own small file, so two people adding different elements add different files.
3. ADR identifiers cannot collide, because they come from issue numbers, and ADR indexes are generated.
4. Accepted ADRs are immutable; changes of mind are new ADRs.
5. Generation is deterministic, with sorted keys and a stable order, so unchanged sources produce no diff.
6. A branch must contain the latest `main` before it merges. Branches take `main` by merge, never by rebase, so nobody
   force-pushes, and each pull request reaches `main` as a single squash commit titled `ADR-n: <title>`.
7. Branches are short-lived: one per issue, merged and ended.

## Versions

An instance's architecture is versioned `major.minor.micro`. GitHub Releases `vX.Y.Z` on `main` are the source of truth.
The lead architect sets major.minor in `aia.json`, in a pull request of its own. Micro is the run number of the build,
so it always increases. Local previews are stamped `<major>.<minor>.dev0`. The methodology itself has its own version, pinned in `aia.json` as `methodology`, which fixes the tooling,
workflows and plugin an instance uses. A flow's engineer is responsible for its end-to-end verification, in coordination with the engineers of its components.

## Skills

The skills are named `/aia:<skill>` and run in an agent that has the plugin. Each page for a role names the skills it uses, and
the [reference](reference.md#skills) lists them all.

Next: [Lead architect](lead-architect.md), [All participants](all-participants.md), [Expert](expert.md) or
[Engineer](engineer.md).
