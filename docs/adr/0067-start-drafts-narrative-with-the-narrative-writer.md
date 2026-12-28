---
id: ADR-67
date: 2026-12-28
issue: 67
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# `/aia:start` drafts narrative with the narrative writer

`/aia:start` drafts the Arc42 narrative of a decision with its own prompt, so the narrative does not follow the shared
narrative style. ADR-58 shipped `aia-narrative-writer` and `aia-narrative-reviewer` for that purpose, and nothing calls
them. This amends ADR-24 and the `/aia:start` specification by prose, and does not supersede them (ADR-4).

## Decisions

1. **The writer drafts narrative only.** `aia-narrative-writer` drafts the Arc42 narrative in `docs/arc42/` that the
   decision affects. `/aia:start` keeps the ADR, the model, the spec sources, the views and the glossary entries.
2. **The brief.** The skill passes the resolution, the ADR as drafted, the model changes and the narrative files the
   decision touches. The writer reads the current ADRs, the glossary and the specifications itself (ADR-58).
3. **A review before the participant sees it.** An author does not review their own work well (ADR-58), so
   `aia-narrative-reviewer` reviews each draft first. The writer fixes the critical findings. The remaining findings,
   including the writer's gaps such as untraceable claims and missing glossary terms, are shown next to the draft.
   Nothing is posted on the issue.
4. **Confirmation as for other sources.** The participant confirms narrative in the existing numbered rounds, one per
   file: accept, edit or skip. Only accepted files are committed.

## Considered Options

- **The skill keeps drafting narrative with its own prompt**: the style would be repeated in the skill and drift from
  the one the reviewer applies.
- **The writer drafts everything**: the writer is limited to narrative by ADR-58, and an ADR is a decision, not
  narrative.
- **Posting the writer's gaps on the issue**: it would put drafting noise in front of every participant on the issue.

## Consequences

- The `/aia:start` specification and the plugin skill describe the writer and reviewer calls. The specification names
  the roles of the agents, not a product (ADR-75).
- A decision whose draft has critical findings takes one more step before the first confirmation round.
