---
id: ADR-5
date: 2026-12-27
issue: 5
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# The model is kept as one fragment per element, and instances hold no tooling code

CALM has no include or merge mechanism, yet many participants change the model at once, so each model element is its
own source file and tooling assembles them. An instance keeps its fragments in `docs/model/`: a header
`architecture.json` plus `nodes/`, `relationships/` and `flows/`, one plain JSON file per element named after its
`unique-id`. The assembler writes the single CALM architecture to `docs/architecture/calm/architecture.json`
(ADR-8). All tooling comes from the methodology repository, so an instance holds only sources, outputs, a config
file and thin workflow stubs.

## Considered Options

- **One large `architecture.json` as the source**: every change touches the same file and conflicts.
- **A context architecture linked to an internal one with `detailed-architecture`**: two models to keep consistent.
- **YAML fragments**: easier to read, but need a conversion step and lose the JSON schema checks of CALM editors.
- **Tooling in the plugin only**: CI runs without Claude Code, so it could not build or verify.
- **Tooling in each instance**: duplicated code that drifts from the methodology.

## Consequences

- Unique ids are kebab-case and unique across all kinds of model element, because ADRs reference them without naming
  the kind. The assembler rejects a fragment whose file name does not match its `unique-id`.
- A node fragment includes its interfaces and controls; a flow fragment includes its transitions. Fragments and the
  assembled output use a fixed key order and a 2-space indent, and the output is sorted by `unique-id`.
- The header holds only the architecture's name, description, metadata and architecture-wide controls. The assembler
  fills CALM's top-level `adrs` list from the accepted ADRs.
- An instance has one assembled model. `detailed-architecture` is reserved for components whose own internals are
  modelled later.
- Labels are encoded as `metadata.labels` on nodes, relationships and flows.
- The methodology repository provides a tooling package (assembler and renderer, with a pinned CALM CLI), reusable
  GitHub workflows, and the plugin, all released under one `vX.Y.Z` tag. An instance pins that version as
  `methodology` in `aia.json` at its root, together with the path to its branding in `docs/brand/`. The methodology
  ships a neutral default brand.
