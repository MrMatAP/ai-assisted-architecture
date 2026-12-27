---
id: ADR-3
date: 2026-12-27
issue: 3
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# ADRs reference model elements; the model is authoritative for what the architecture is

ADRs (why) and the CALM model (what) are both sources, so their relationship has to be checkable without AI. An ADR's
front-matter lists the unique ids of the model elements it `introduces`, `changes` or `removes`; the model stores no
links back to ADRs, and the outputs generate those. Every structural change needs an ADR in the same pull request that
names the affected ids, which `/aia:verify` checks with `calm diff`. The model is authoritative for what the
architecture is now; when an ADR disagrees with it, that is a discrepancy, fixed by correcting the model or by a
superseding ADR.

## Considered Options

- **Links on both sides** (ADR front-matter and `metadata.adrs` on model elements): rejected, because two copies of
  one link drift, and every change to an element would also touch its metadata.
- **Links only on model elements**: rejected, because immutable ADRs would then lose their history whenever an element
  is edited or removed.
- **ADRs only for significant changes, judged by people or AI**: rejected, because it cannot be checked
  deterministically.

## Consequences

- Unique ids are never reused or renamed; a rename is a removal plus an introduction, recorded in an ADR. An id named
  in an ADR's `introduces` or `changes` must exist in the model unless a later ADR `removes` it, so the ADRs form a
  checkable history of every model element.
- One resolved issue normally yields one pull request with one ADR; a pull request holds several ADRs only for
  decisions that could be superseded independently.
- The first model has no exemption: an existing system is brought in with a single baseline ADR introducing all its
  elements.
- Non-structural changes (descriptions, labels, metadata) need neither an ADR nor an issue; the structural-change
  check sends any structural change back through the full workflow.
