# AI-Assisted Architecture Methodology

The language of a methodology for designing the architecture of a large-scale system collaboratively, with AI
assistance.

## Language

### Instances

**Instance**:
A repository that designs one system's architecture with this methodology.
_Avoid_: project, installation, sample (except for the proof of concept)

**Instance config**:
The `aia.json` file at an instance's root, holding the architecture version's major.minor, the pinned methodology
version and the instance's settings.
_Avoid_: settings, manifest

### Sources and outputs

**Source**:
A file participants change through pull requests, from which the outputs are built.
_Avoid_: input, original

**Output**:
A file under `generated/`, written only by the build and rendered from the sources without AI.
_Avoid_: artefact (when meaning only generated files), generated docs

**`src/`**:
The folder of the sources you write: the Arc42 narrative, the brand and the deferrals. A skill may propose a change
there, which you confirm (ADR-106).
_Avoid_: docs, input

**`drafted/`**:
The folder of the sources the skills draft from decisions and you may correct: ADRs, model fragments, spec sources and
views (ADR-106).
_Avoid_: intermediate, generated (for these files)

**`generated/`**:
The folder of the outputs, written only by the build (ADR-106).
_Avoid_: build folder, docs

**ADR**:
A source recording why one decision was made, as a terse narrative for agents to consume.
_Avoid_: decision document, design note

**Model**:
The CALM description of what the architecture is now, assembled from its fragments into one architecture per
instance.
_Avoid_: architecture file, CALM document

**Model element**:
A node, relationship, flow or interface of the model, identified by its unique id.
_Avoid_: CALM object

**Component**:
A part of the system with its own boundary, made up of one or more internal model elements.
_Avoid_: module, subsystem

**Flow**:
A sequence of interactions between model elements that achieves something for the business.
_Avoid_: process, use case, journey

**Proposed label**:
A component or flow label created during Discovery, before the element it names is in the model.
_Avoid_: draft label, placeholder label

**Retired label**:
A label whose element has been removed or whose idea was dropped, kept for the issues that carry it.
_Avoid_: deleted label, archived label

**View**:
A declared selection of model elements, drawn as a branded diagram that stays in step with the model.
_Avoid_: diagram (for the definition), perspective

**Headline diagram**:
One of the two branded diagrams for decision-makers: the system in its context, and its building blocks.
_Avoid_: hero diagram, overview picture

**Illustration**:
A picture drawn by hand that the model cannot express, shown as such in the documentation.
_Avoid_: diagram (when it is not generated)

**Fragment**:
A source holding one model element, named after its unique id.
_Avoid_: CALM file, partial

**Structural change**:
A change to the model that adds or removes a model element, or changes a relationship's type or protocol.
_Avoid_: significant change, breaking change

**Baseline ADR**:
The ADR that brings an existing system's architecture into the model, introducing all of its model elements at once.
_Avoid_: initial import, bootstrap ADR

**ADR id**:
The identifier of an ADR, taken from the issue it resolves, such as `ADR-42` or `ADR-42.2`.
_Avoid_: ADR number (when meaning a sequence)

**Build**:
The CI run after every merge to `main` that regenerates the outputs, proposes them and releases the architecture
version; not a skill.
_Avoid_: aia-build

**Methodology issue**:
An issue about the methodology itself, filed in the methodology's repository in generic terms, never naming the
instance it came from.
_Avoid_: feedback ticket, upstream bug

**Leak check**:
The comparison of a methodology issue draft with an instance's own names before it is filed; it warns, and a match
passes only with explicit approval.
_Avoid_: sanitiser, redaction

**Skill**:
A step of the workflow that a participant runs in an agent from the `aia` plugin, named `/aia:<skill>`.
_Avoid_: command, script

**Decision pull request**:
The pull request that `/aia:merge` raises from an issue branch, holding one ADR and the source changes it implies,
titled `ADR-<n>: <title>`. Its approvers review it, and its merge closes the issue it resolves; when the issue is
split into several ADRs, only the last one's merge closes it.
_Avoid_: ADR PR, feature PR

**Build pull request**:
The pull request through which the build proposes regenerated outputs to `main`, titled with the next architecture
version.
_Avoid_: release PR, integration PR

**Architecture version**:
The `major.minor.micro` version of an instance's architecture, released on `main` by the build.
_Avoid_: release, methodology version

**Baseline issue**:
The issue through which an existing system's architecture is brought into an instance.
_Avoid_: import ticket, migration issue

**Issue branch**:
The branch on which one decision is drafted, named after the issue it resolves.
_Avoid_: feature branch, topic branch

**Squash commit**:
The single commit through which a pull request reaches `main`, titled with the ADR it adds.
_Avoid_: merge commit

**Discrepancy**:
A disagreement between sources, such as an ADR naming a model element that does not exist.
_Avoid_: inconsistency

**Finding**:
One item `/aia:verify` reports, with a stable code and a severity.
_Avoid_: issue (which is a GitHub issue), violation

**Severity**:
How a finding counts: an error must be resolved or deferred, a warning never blocks, and advice is an AI judgement that
never blocks.
_Avoid_: priority, level

**Review rating**:
How the narrative reviewer rates one of its findings: critical, warning or suggestion. A scale of its own, distinct from
**Severity**: every rated finding is advice and never blocks (ADR-68).

**Deferral**:
The lead architect's approval to merge despite an error, recorded together with the follow-up issue that will resolve
it. _Avoid_: waiver, exception, suppression

### People

**Participant**:
Anyone who takes part in the end-to-end design of the architecture, through issues, through git, or both. Every other
role is a participant.
_Avoid_: collaborator, user, stakeholder

**Author**:
The participant who opened an issue, as GitHub records it.
_Avoid_: creator, reporter

**Claimed-by**:
The participant who claimed an issue and drives its decision into an ADR.
_Avoid_: owner, driver, assignee (when meaning the decision's driver)

**Contributor**:
A participant who shaped a decision by commenting on its issue or reviewing its pull request, or whom the claimed-by
participant names.
_Avoid_: co-author, reviewer (when meaning the recorded list)

**Facilitator**:
A participant who relays questions to an expert without GitHub and posts the expert's answers on their behalf.
_Avoid_: proxy, delegate

**On-behalf answer**:
A comment or review in which a facilitator states who actually gave the answer, which counts as that person's.
_Avoid_: proxy vote, relayed comment

**Root map**:
The wayfinder map that holds an instance's open architecture questions, charted by the lead architect.
_Avoid_: master map, backlog

**Resolution comment**:
The comment that records an issue's resolution in a fixed template, from which a decision is drafted.
_Avoid_: summary, conclusion

**Lead architect**:
The participant accountable for the consistency of the whole architecture, who spins up and leads the effort and takes
part in defining the topics to be grilled. The fallback for every other role, who may always approve, on behalf of an
approver or as an override, and who may assume every role and typically wears an expert hat as well. Approving their own
decisions is the `review.lead_self_approval` option, on by default.
_Avoid_: chief architect, architecture owner

**Expert**:
A participant grilled on the topics the lead architect defines for their discipline, such as compliance, security or
operations, who may define new topics. Experts for a discipline listed in `review.consulted_only` (none by default) are
never counted among a decision's approvers.
_Avoid_: discipline expert, specialist, SME

**Discipline label**:
A `discipline::<name>` label on an issue or model element naming a discipline it concerns.
_Avoid_: domain label, team label

**Approver**:
A participant whose approval a decision needs for a model element, when approvals are enforced: its experts or the lead
architect before hand-off, its engineer after. The lead architect may always approve instead.
_Avoid_: owner, reviewer

**Hand-off**:
The reviewed transfer of a component or flow to engineering, after which its engineering spec is published.
_Avoid_: release, sign-off

**Hand-off pull request**:
The pull request that `/aia:handoff` raises from `aia/handoff-<first-id>`, titled `Hand off: <ids>`, recording the
engineer and the runtime contacts of the elements it names once their readiness check passes. The lead architect's
approval declares the hand-off.
_Avoid_: release PR, sign-off PR

**Readiness check**:
The deterministic criteria a component or flow must meet before it can be handed off.
_Avoid_: quality gate, definition of ready

**Engineering spec**:
The description of what engineers must build for one component or one flow, published as an issue at hand-off.
_Avoid_: ticket, design doc

**Spec source**:
The part of an engineering spec written by participants and kept in git; the rest is generated.
_Avoid_: spec template, spec draft

**Contract Proposal**:
The architecture's draft of a contract, an OpenAPI, AsyncAPI or prose document in `drafted/contracts/<provider-id>/`
that a relationship names in `metadata.specification` (ADR-161, ADR-165). It is handed to the engineer, who may depart
from it when realizing it. Required between the instance's own components, optional at an external end. In CALM an
*interface* belongs to a node; the contract is the document that specifies it.
_Avoid_: interface spec, API spec

**Contract Realization**:
Where the implemented contract is published, an `https://` URL in a relationship's `metadata.realization` (ADR-161).
At an external end it is enough on its own: the external system owns the contract (ADR-165).
_Avoid_: implementation link

**User story**:
A need of a user that a component or flow must meet, confirmed by the participants of the issue it came from.
_Avoid_: use case, feature

**Requirement**:
A statement a component or flow must fulfil, with the success criteria that show it does.
_Avoid_: acceptance criterion (which is a success criterion)

**Success criterion**:
The measurable condition under which a requirement counts as met.
_Avoid_: KPI, definition of done

**Engineer**:
The participant who builds and changes a component or flow and to whom its engineering spec is assigned at hand-off. A
flow's engineer is responsible for its end-to-end verification, coordinating with the engineers of its components.
Replaces "engineering owner" (ADR-59).
_Avoid_: developer, implementer, engineering owner

**Runtime contacts**:
The Ops team, Ops head and hotline recorded for a component at hand-off, rather than GitHub logins. Replaces "runtime
owner" (ADR-59); the operations discipline's experts are consulted on its design (ADR-71).
_Avoid_: runtime owner, operator, support

**Grilling variant**:
How a participant is grilled: through `/aia:discover` for their discipline when they have access to the git repository
holding the architecture and to an agent for grilling, or on an issue with the help of a facilitator when they do not.
_Avoid_: mode, channel

**Handover**:
A change of the lead architect: a pull request that changes `roles.lead_architect`, approved by the outgoing or the
incoming lead architect, and by both when approvals are enforced (ADR-72).
_Avoid_: succession, transfer

**Challenge**:
A regular issue labelled `aia:challenge` in which an engineer disputes a handed-off engineering spec; the spec issue
carries `aia:challenged` while a challenge is open (ADR-76).
_Avoid_: objection, spec change request

**Project Manager**:
The person who gets the engineering specs implemented and monitors progress, and who involves Operations in the
implementation together with the engineer; a role outside the methodology's workflow, which does not describe it
further (ADR-76).
_Avoid_: delivery lead, scrum master
