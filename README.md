# MrMat :: AI-Assisted Architecture Methodology

This repository documents a reusable **methodology for designing the architecture of a large-scale system 
collaboratively**, with
AI help. The methodology is public, its "instantiation" for a specifc system is expected to be private.

## Goals and Artefacts

### Final Artefacts

Ultimately the results of what is being worked out with this methodology are:

* Architectural Documentation, written for humans in the form of [Arc42](https://arc42.org/documentation/). Part of
  this documentation includes at least two diagrams in the form of info-graphics. The first diagram is a high-level
  view of the system how it interacts with other systems. The second diagram is a detailed, zoomed-in view of the
  internal systems architecture.
* Architecture as Code in the form of [Finos CALM](https://calm.finos.org)
* Detailed engineering specs in the form of GitHub issues, describing the requirements and success criteria for
  engineers to implement the individual
  components of the system. Every spec contains at least one user-story for the functional requirement, technical
  requirements and their success criteria. A spec is also required to give the implementing engineer a perspective of
  how their component participates in the overall system. A spec must always contain an excerpt of the internal systems
  architecture diagram with the spec's component highlighted. Flows the component participates in are highlighted in
  the architecture diagram as well as a detailed interface description of the flow itself. All engineering specs are
  labelled with the 'eng-spec' label as well as a component and flow label they are for.

### Intermediate Artefacts

There are a number of intermediate artefacts leading towards the final artefacts. These are:

* Wayfinder and Grilling issues, grouped by maps and labels by both humans and agents. In addition to the usual
  wayfinder and grilling labels, the issues have component and flow labels. It is expected that the component and flow
  labels are the result of the grilling, they are not required to be present on an issue from its creation. An issue
  requires to have an assignment to either a component or flow when it is closed.
* ADRs are the result of issue grilling, these are committed into the repository.

### Meaning of Labels

**Flow Labels** take the form of `flow::<name>`. They are assigned to all issues that have some relation to the flow
the label is for. It is expected that issues may have more than one flow label.

**Component Labels** take the form of `component::<name>`. They are assigned to all issues that have some relation to
the component the label is for. Just like for flow labels, issues may have more than one component label. However, it
is generally expected that engineering spec issues deal with a single component.

Intermediate and Final artefacts should
reference the flows and components they are related to. If the artefact is written in Markdown then the applicable
flows should be rendered as front-matter beyond the description in the main body targeting human readers. If the
artefact supports metdata such as CALM then the flow labels are encoded as such.

## Collaboration & Workflow

Several participants work together on the architecture of a large-scale system. Each brings their own expertise
(architecture, engineering, compliance, etc.) at varying levels of experience. All participants work in a single git
repository that holds the current state of the architecture. Its `main` branch always holds a consistent
architecture.

Participants work through a small set of skills. The skills make participation simple and keep the architecture
consistent:

| Skill         | Run from               | What it does                                                                                                                                                                               |
|---------------|------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `aia-start`   | `main`                 | Creates a short-lived collaboration branch for one topic, named `collab/<participant_name>/<topic>`, and switches to it.                                                                   |
| `aia-catchup` | a collaboration branch | Rebases the branch onto the latest `main`, then runs `aia-verify` on the result so the participant can resolve any discrepancies introduced.                                               |
| `aia-verify`  | any branch             | Checks the architecture for consistency and reports discrepancies. Each discrepancy must be resolved, or raised as a follow-up issue, before the change is committed to its target branch. |
| `aia-preview` | any branch             | Builds a preview of the architecture as it stands on the current branch into `build/preview`                                                                                               |
| `aia-merge`   | a collaboration branch | Runs `aia-verify` on the branch combined with the latest `main`, then raises a pull request to merge the branch into `main`.                                                               |
| `aia-build`   | `main`                 | Creates a new `integration/date` branch and builds the architecture, engineering specs and CALM from the ADRs. Upon success, it raises a PR to merge this into main                        |

1. The participant runs `aia-start` to update the main branch clone and create their collaboration branch for a
   specific topic to be worked out.
2. The participant changes the architecture on that branch. At any time they can run `aia-verify` for a consistency
   report, or `aia-preview` to see the architecture as it stands on their branch.
3. When time has passed or others have merged into `main`, the participant runs `aia-catchup` to bring their branch up
   to date, and resolves any discrepancies it reports.
4. When their contribution is ready, the participant runs `aia-merge`. It checks that the contribution is consistent
   with the current `main` and raises a pull request. The participant must resolve every discrepancy before the pull
   request can be merged. `ain-merge` can be executed multiple times to update an existing merge request with such
   updates.
5. Once the pull request is approved and merged, `main` has the collaboratos contributions. The collaboration branch
   ends with the merge. The next topic starts again with `aia-start`. It is important to remind the collaborator that
   their upstream contributor branch has been deleted and that they must run `aia-start` from main again.
6. The lead architect will execute `ain-build` on the main branch to re-generate the output artefacts.

### Avoiding merge conflicts

The architecture is committed to the repository, but many participants change it at once. Merge conflicts happen when
two branches change the same lines, so the repository is laid out so that every file has a single writer, or two
contributions never touch the same lines.

1. **Participants edit sources; only CI writes outputs.** On collaboration branches, participants change only the
   sources: the ADRs in `docs/ADR` and the CALM model fragments. `aia-preview` builds into a directory ignored by git.
   After each merge, a CI job regenerates the outputs, `docs/Architecture` and `docs/Calm`, and commits them to `main`.
   The outputs stay committed and browsable, but they have one writer and cannot conflict. A CI check rejects any pull
   request that edits them by hand.
2. **One small file per thing.** Each ADR is its own file, and the CALM model is kept as one fragment per node,
   relationship or flow rather than a single large document. Tooling assembles the fragments into the full CALM
   architecture. Two participants adding different nodes therefore add different files.
3. **ADR identifiers cannot collide.** Sequential numbers break when two branches both create the next number. ADRs are
   identified by a date and a short slug, or numbered when they are merged. Any index of ADRs is generated, never
   maintained by hand.
4. **Accepted ADRs are immutable.** A change of mind is a new ADR that supersedes the old one, so existing files are
   not edited.
5. **Generation is deterministic.** Outputs are produced with sorted keys, a stable order and a formatter, so
   regenerating unchanged input produces no diff.
6. **Branches are verified up to date before merging.** Branch protection requires a pull request to contain the
   latest `main`, and `aia-verify` runs in CI as a required check. This catches what git cannot: two changes that are
   each consistent on their own but contradict each other once combined. It also means consistency does not rely on
   participants remembering to run the skills.
7. **Branches are short-lived.** One branch per topic, merged and ended, keeps the distance from `main` small, which
   keeps both textual conflicts and discrepancies small.

## Open questions

- **What exactly do participants edit?** ADRs only, CALM fragments only, or both? If both, how do ADRs and CALM
  fragments relate to each other, and which one wins when they disagree?
- **How are CALM fragments laid out and assembled?** The file layout, and the tooling that assembles the fragments
  into a single CALM architecture.
