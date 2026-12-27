---
id: ADR-9
date: 2026-12-27
issue: 9
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# Discipline experts own the architecture until hand-off, and review is requested, not enforced, by default

Engineering owners are rarely known before the whole architecture is settled, and segregation of duties may keep
runtime owners off GitHub, so ownership cannot rest on the people who will build and run a component. Until a
component or flow is handed off, it is owned by the discipline experts for its `discipline::` labels, or by the lead
architect when it has none. At hand-off its engineering spec source records an engineering owner (a GitHub login) and a
runtime owner (Ops team, Ops head and hotline). `/aia:verify` derives the approvers of every element a decision names
and requests their reviews; it blocks only when the instance enables enforcement.

## Roles

- **Participant**: anyone taking part.
- **Lead architect**: accountable for the consistency of the whole; approves deferring a discrepancy, declares a
  component or flow ready for hand-off, and is notified of the build's pull requests.
- **Discipline expert**: consulted on decisions touching their discipline, such as compliance or security.
- **Owner**, per component or flow, with an engineering aspect (builds and changes it, assigned its engineering spec)
  and a runtime aspect (operates it).
- **Author**, **claimed-by** and **contributors**, per issue and ADR (ADR-4).

## Considered Options

- **Name the engineering owner when a component is introduced**: rejected, because engineering owners are usually not
  known until the architecture is settled.
- **The lead architect speaks for everything until hand-off**: concentrates every review on one person; kept only as
  the fallback.
- **Enforce reviews through GitHub permissions**: entitlements in the repository are managed outside the methodology.
- **Runtime owners as GitHub logins**: segregation of duties may forbid it.

## Consequences

- Model elements carry `discipline::<name>` labels next to their component and flow labels, set by the decisions that
  introduce or change them.
- The **approvers** of an element are its discipline experts, or else the lead architect; after hand-off, its
  engineering owner. A decision needs the approval of the approvers of every element its ADR names, plus the experts
  for the discipline labels on its issue. When the participant who claimed the issue is an approver, their own
  approval counts, recorded by `/aia:verify` as self-approved.
- Runtime owners are informational: the spec and the generated docs list them, and `/aia:verify` notes on a pull
  request the team, head and hotline of every handed-off element it touches. Consultation is not tracked.
- Owners are recorded in the engineering spec source's front-matter:

  ```yaml
  owners:
    engineering: dave
    runtime:
      ops_team: Payments Operations
      ops_head: Jane Example
      hotline: "+00 000 000 000"
  ```

  A component needs all three runtime fields at hand-off; a flow may omit the runtime owner.
- The instance config gains the lead architect, the discipline roster, defaults for the runtime owner fields, whether
  the build's pull requests open with auto-merge (default on), and whether review is enforced (default off):

  ```json
  {
    "version": "2.1",
    "methodology": "1.4.0",
    "brand": "docs/brand",
    "roles": { "lead_architect": "alice", "disciplines": { "compliance": ["bob"] } },
    "runtime_defaults": { "ops_team": "Operations", "ops_head": "Jane Example", "hotline": "+00 000 000 000" },
    "build": { "auto_merge": true },
    "review": { "enforce": false }
  }
  ```
- Who may merge into `main` is managed outside the methodology.
- A discipline expert without GitHub is a roster entry by name, and approves through a facilitator's review on their
  behalf (ADR-11).
