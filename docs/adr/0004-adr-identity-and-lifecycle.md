---
id: ADR-4
date: 2026-12-27
issue: 4
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# ADRs are identified by their issue and carry no stored status

ADRs are terse narratives for agents, drafted on many branches at once and immutable once merged, so their identity
cannot collide and nothing in them may need editing later. An ADR is identified by the issue it resolves, `ADR-<issue>`
(`ADR-<issue>.<n>` for further independent ADRs from the same issue), in `docs/adr/<issue, four digits>-<slug>.md`. It
uses a minimal template: a title, one to three sentences of context, decision and why, and optional "Considered
Options" and "Consequences". Its status is derived, never stored.

## Front-matter

```yaml
id: ADR-42
date: 2027-01-04
issue: 42
author: alice            # GitHub login of whoever opened the issue
claimed_by: bob          # GitHub login of whoever claimed the issue and drives the decision
contributors: [carol]    # GitHub logins, or { name, via } for answers given on someone's behalf (ADR-11);
                         # fixed by /aia:merge at its last update before the merge
supersedes: [ADR-17]     # optional
introduces: []           # model element unique ids (ADR-3)
changes: []
removes: []
concerns: []             # elements the decision applies to without changing them
```

Contributors are everyone who commented on the issue, everyone who reviewed or commented on the pull request, and
anyone `claimed_by` names; bots and AI agents are excluded. AI involvement is not recorded. The ADR's component and
flow labels are derived from its four id lists, never written by hand.

## Lifecycle

- **Proposed**: on a branch or in an open pull request.
- **Accepted**: merged to `main`.
- **Superseded**: a later ADR lists it under `supersedes`; tooling derives this into the outputs.
- **Rejected**: its pull request was closed unmerged; the rejection is recorded on the issue.
- **Withdrawn**: superseded by an ADR whose decision is that it no longer applies.

## Considered Options

- **Date and slug as identifier**: unique, but does not lead to the discussion behind the decision.
- **Number assigned at merge**: the identifier changes after review and breaks references written in the pull request.
- **Sequential numbers** (the default of the domain-modeling skill): collide as soon as two branches add an ADR.
- **A stored status field**: superseding would mean editing an accepted ADR.
- **MADR or Nygard templates**: more sections than agents need.
