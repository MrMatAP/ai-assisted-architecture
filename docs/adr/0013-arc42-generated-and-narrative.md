---
id: ADR-13
date: 2026-12-27
issue: 13
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# Arc42 is a narrative skeleton with generated blocks, and diagrams are views of the model

No tool generates Arc42 from a model, and Arc42 must read as human documentation, so the methodology ships its own
templates. Each section has a narrative source; the template renders it and adds the blocks generated from the model,
the ADRs and the spec sources, in a default order or where the narrative places them. Every diagram the build draws is
a view of the model rendered with the brand. Views beyond the built-in ones are declared in files; illustrations drawn
by hand are allowed, but marked as not derived from the model.

## Sections

| §  | Section                   | Mode                    | Generated blocks                                                                       |
|----|---------------------------|-------------------------|----------------------------------------------------------------------------------------|
| 1  | Introduction and Goals    | narrative               | none                                                                                   |
| 2  | Constraints               | narrative + generated   | architecture-wide controls                                                             |
| 3  | Context and Scope         | generated + narrative   | context diagram (headline 1); partner table from relationships crossing the boundary   |
| 4  | Solution Strategy         | narrative               | links to the ADRs it names                                                             |
| 5  | Building Block View       | generated + narrative   | building-block overview (headline 2); black-box table per component, linking its spec  |
| 6  | Runtime View              | generated               | per flow: excerpt with numbered steps, step table, link to its flow spec               |
| 7  | Deployment View           | generated + narrative   | `deployed-in` diagram and mapping table                                                |
| 8  | Crosscutting Concepts     | narrative + generated   | controls and discipline labels across elements                                         |
| 9  | Architecture Decisions    | generated               | ADR index from front-matter, with status and supersession                              |
| 10 | Quality Requirements      | narrative + generated   | flow budgets from flow specs as quality scenarios                                      |
| 11 | Risks and Technical Debt  | narrative + generated   | open deferrals from `docs/deferrals.yml`                                               |
| 12 | Glossary                  | generated               | the instance's `GLOSSARY.md`                                                           |

Generated blocks use only files in git, never live issue data, so the build stays deterministic.

## Narrative sources

- `docs/arc42/NN-<slug>.md`, one per section, created by `aia-bootstrap` with the arc42 prompts as comments.
- The template renders the narrative, then the section's generated blocks in their default order. A directive such as
  `<!-- aia:context-diagram -->` places a block explicitly; each block appears once. An unknown directive is an error.
- A missing or empty narrative renders a visible "Not yet written" marker and is a warning; it never holds back
  hand-off.

## Diagrams

- **Headline diagrams:** the §3 context diagram (the system as one box, its external systems and actors) and the §5
  building-block overview (components and their internals). They are embedded in Arc42 and exported on their own as
  branded SVG and PNG for decision-makers.
- **Runtime:** each flow is drawn as an excerpt of the building-block diagram with numbered steps, as in the
  engineering specs. Sequence diagrams may follow as an extension of the renderer.
- **Views:** `docs/views/<name>.json` selects elements by id, label or node type, with optional depth and title, and is
  rendered like the built-in diagrams. Narrative and spec sources place it with `<!-- aia:view <name> -->`. A view
  naming an element that does not exist is an error; a view that selects nothing is a warning.
- **Illustrations:** SVG, PNG or draw.io files in `docs/arc42/assets/`, embedded as Markdown images, for what the model
  cannot express. They are copied unchanged, without branding, and captioned "Illustration, not generated from the
  model".

- **Look** (decided with the branded-diagram prototype): a clean, technical style with a title, a one-line subtitle,
  the brand logo and a legend of what the diagram shows. Edge labels sit on a background next to their edge. A flow
  shows the whole building-block diagram with everything outside it dimmed, numbered steps on its edges and a step
  list beside it. Context diagrams and views run left to right, building-block and flow diagrams top to bottom.
  Headline diagrams are scaled to fill a fixed canvas (16:9 or A4) for slides; flows and views take the size of their
  content. `brand.json` sets colours, fonts and sizes, spacing, canvas, legend, node-type styles, the external style
  and may override the direction per diagram.

The output format and location are decided with the build pipeline.

## Considered Options

- **Generating whole sections, prose included**: would need AI at build time.
- **Narrative only, with diagrams drawn by hand**: diagrams would drift from the model.
- **Mermaid for runtime sequences**: rejected for the methodology's diagrams; it cannot carry the branding.
- **Forbidding illustrations drawn by hand**: some content, such as a business concept, has no place in the model.
