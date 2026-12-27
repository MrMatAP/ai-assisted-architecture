---
id: ADR-23
date: 2026-12-27
issue: 23
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# Instances are set up by an interview, and their architecture is versioned by tags

An instance needs the same configuration, folders, labels and pipeline every time, and the people setting one up should
not have to know them, so the `/aia:bootstrap` skill sets up an instance through a guided interview inside a clone of an
existing repository. The instance architecture is versioned `major.minor.micro`: the lead architect sets major.minor
in `aia.json`, and the build bumps micro on every run and tags `main`.

## Bootstrap

- **Scope:** runs in a clone of an existing repository; never creates repositories or changes their visibility,
  access or settings. It ends with a checklist of the repository settings an instance needs, such as allowing GitHub
  Actions to create pull requests.
- **Interview:** the system's name and one-line description (no default), the methodology version (latest release),
  the lead architect (the current GitHub user), the disciplines and their experts (checked against the repository's
  collaborators), the runtime-owner defaults, `build.auto_merge` (on), `review.enforce` (off), and the branding
  (neutral default or the instance's colours, font and logo).
- **Files:** `aia.json`; the `docs/model/` header with empty `nodes/`, `relationships/` and `flows/`; `docs/adr/`;
  `docs/brand/`; the GitHub Actions pipeline as workflow stubs pinned by commit hash and marked
  `# managed by aia-bootstrap`; `build/preview/` in `.gitignore`; and the agent-skills configuration (an "Agent skills"
  section in `AGENTS.md` or `CLAUDE.md` and `docs/agents/*.md`) so that other skills file GitHub issues, use the triage
  labels and name ADRs after their issue.
- **Labels:** triage, `wayfinder:*`, and `discipline::<name>` for each discipline on the roster. `component::` and
  `flow::` labels follow the model once it has elements.
- **Existing workflows:** it stops if `.github/workflows/` holds a workflow without its marker. Run again, it offers the
  current values as defaults and updates only its own files.
- **Delivery:** on `main` it creates the branch `aia/bootstrap`; on any other branch it commits there. Either way it
  asks whether to open a pull request.
- **Existing systems:** it offers to open a baseline issue, "Baseline: bring in the existing architecture", listing
  the kinds of sources worth linking: structured specs (CALM, Structurizr, OpenAPI, AsyncAPI, protobuf), service
  catalogs, infrastructure as code, documents and diagrams, and runtime evidence. The baseline then runs through the
  regular workflow: the AI takes stock of the linked sources and posts candidate model elements with their provenance
  on the issue, grilling settles the boundary, ids and disciplines, and the pull request holds the baseline ADR.
  Sources are linked, never copied. A large system may have one baseline ADR per area (`ADR-<issue>.<n>`), amending
  the single baseline ADR of ADR-3.

## Versioning

```json
{
  "version": "2.1",
  "methodology": "1.4.0"
}
```

- `version` in `aia.json` holds the instance architecture's major.minor. The lead architect changes it with
  `/aia:version-bump`, in a pull request of its own (ADR-14), never as part of a decision, because concurrent decisions
  would clash over it.
- Micro is the run number of `aia-main.yml`, computed by `mrmat-versioning-action` with major.minor from
  `version`. It always increases, needs no tag lookup and cannot collide; it has gaps (every run consumes a number)
  and does not restart when major.minor changes (`2.1.57` may be followed by `2.2.59`). The build writes the
  version into its outputs and names its pull request after it.
- Once a build pull request merges, `mrmat-release-action` creates a GitHub Release `vX.Y.Z` on `main` with
  generated notes, which list the decision and fix pull requests merged since the previous release; no `latest` tag
  is moved. Releases, and their tags, are the source of truth for the full version.
- Local previews (`/aia:preview`) are stamped `<major>.<minor>.dev0` and marked PREVIEW; only `aia-main.yml` on `main`
  produces a release version.
- The reusable workflow calls `mrmat-versioning-action` and `mrmat-release-action` pinned by commit hash.
- The methodology repository versions itself the same way (`ecosystem: javascript`): its release build writes the
  computed version into the npm package and `plugin.json`, so tag, package and plugin versions always agree.
- `/aia:verify` blocks a `version` lower than the latest tag's major.minor.
- `methodology` pins the methodology release used for the tooling, workflows and plugin (ADR-5).

## Considered Options

- **Claimants choose a major or minor bump in their pull request**: concurrent pull requests would clash.
- **Micro as one more than the highest tag**: needs a tag lookup and can race; the run number cannot.
- **Bare tags without releases**: no readable changelog of the architecture.
- **Bootstrap creates the repository**: repository management lies outside the methodology.
- **Bootstrap writes the baseline ADR**: bringing in an existing system is design work and belongs in the regular
  workflow.
