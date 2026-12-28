---
id: ADR-71
date: 2026-12-28
issue: 71
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# Operations is consulted early, as a discipline that never approves a decision, and is asked to approve the implementation

<!-- DRAFT scaffold from the brief on issue 71. The decisions below are proposed; the claimant confirms or changes them. -->

ADR-9 makes Operations informational: recorded at hand-off, listed in the spec, and not consulted in any tracked way.
Operations has constraints and requirements on the system and consumes the architecture, in particular the design of
components and flows, as reference. So it is consulted while a component or flow is worked out, through a discipline
named `operations`, but its experts are never among the approvers of a decision, and nothing blocks without it. It is
also asked to approve the implementation, which the methodology only recommends and does not check. This amends ADR-9
(Operations is no longer only informational) and ADR-11 (the grilling asks operability questions).

## Decisions

1. **Consulted early, softly.** Operations is consulted while a component or flow is grilled. An expert or the lead
   architect may grill without it, and no review or merge waits for it.
2. **A discipline that never approves.** `operations` is a discipline on the instance roster, with
   `discipline::operations` labels, mentions on issues and, for people without GitHub, a facilitator (ADR-11). The
   experts of a consulted-only discipline are never counted among a decision's approvers, even with `review.enforce`
   on: an element with only that label falls back to the lead architect (ADR-9). The set of consulted-only disciplines
   is `operations`.
3. **Its input is ordinary requirements.** Constraints and requirements from Operations are requirements in the spec
   source with success criteria, agreed in the resolution. There is no operational requirement type.
4. **The implementation.** The methodology says Operations must be consulted on the implementation and recommends that
   its approval is recorded as a comment on the `eng-spec` issue. No skill or check requires or verifies it.
5. **Operability in the grilling.** `/aia:discover` asks, on a ticket about a component or flow, which signals the
   element emits, how an incident is detected and handled and by whom, and its capacity and availability needs, in a
   round of its own. The answers become requirements (3); the resolution template does not change.
6. **Bootstrap suggests it.** `/aia:bootstrap` suggests `operations` as a discipline and does not add it by default.

## Considered Options

- **Operations as an approver of decisions**: every decision on a handed-off element would wait for a team that
  segregation of duties may keep off GitHub.
- **A separate consultation mechanism**: the roster, labels and facilitators already do this for disciplines.
- **A tracked record of consultation and approval**: more machinery than the methodology needs, and the
  implementation lives outside the instance.
- **A new operational requirement type**: a second kind of requirement with no different handling.

## Consequences

- `approversOf` and the issue-label approvals in `/aia:verify` skip consulted-only disciplines (AIA-W005 is unchanged
  otherwise).
- The user guide pages for Operations, Engineer and Lead architect state this once it merges (#66).
- The older terms "runtime owner" and "engineering owner" in ADR-9 are renamed separately (#59).
