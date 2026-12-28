---
id: ADR-71
date: 2026-12-28
issue: 71
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# Experts, an Engineer and optional approvals: Operations is an Expert like any other

ADR-9 names a discipline expert, an owner with an engineering and a runtime aspect, and treats Operations as
informational. The roles are fewer than that. Operations has constraints and requirements on the system and consumes
the design of components and flows, which makes it an expert for a discipline like any other. How a participant
contributes depends on their access, not on their role, and approvals are an optional feature. This amends ADR-9 (the
roles, the approvers and Operations being informational) and ADR-11 (who is grilled, and how).

## Decisions

1. **Four roles.** A **participant** is anyone who takes part in the end-to-end design of the architecture; the other
   roles are participants. The **lead architect** may assume all roles and typically wears an expert hat as well; they are
   accountable for the consistency of the whole, spins up and leads the
   effort, takes part in defining the topics to be grilled, and is the fallback for every other role. An **expert**
   (renamed from "discipline expert") is grilled on the topics the lead architect defines and may define new ones. An
   **engineer** builds and changes a component or flow and is assigned its engineering spec at hand-off.
2. **Operations is an expert.** Operations is an expert for `discipline::operations`, so there is no separate
   Operations role. The Ops team, Ops head and hotline stay recorded at
   hand-off as metadata of the component or flow (ADR-9); only their naming is open (#59).
3. **Two ways to be grilled.** A participant who has access to the git repository holding the architecture and to an
   agent for grilling is grilled through `/aia:discover` for their discipline. A participant without is grilled on an
   issue with the help of a facilitator (ADR-11). The choice is the participant's and changes nothing about the
   decision.
4. **Approvals are optional.** Reviews are requested and approvals are enforced only when `review.enforce` is on
   (ADR-9). The approvers of an element are its experts, else the lead architect; after hand-off, its engineer. The lead
   architect may always approve, on behalf of any approver and as an override: their approval satisfies every approval
   a decision needs. Whether that includes decisions they claimed themselves is `review.lead_self_approval` in
   `aia.json`, on by default.
5. **Consulted-only disciplines.** An expert for a consulted-only discipline is grilled but never counted among the
   approvers, even with `review.enforce` on: an element with only that label falls back to the lead architect. The set
   is `review.consulted_only` in `aia.json` and is empty by default, so an expert for `operations` approves like any
   other expert.
6. **Input is ordinary requirements.** Constraints and requirements from experts, Operations included, are
   requirements in the spec source with success criteria, agreed in the resolution. There is no operational
   requirement type.
7. **The implementation.** The methodology says Operations must be consulted on the implementation and recommends that
   its approval is recorded as a comment on the `eng-spec` issue. No skill or check requires or verifies it.
8. **Operability in the grilling.** Operability matters to every expert and especially to Operations. `/aia:discover`
   asks, on a ticket about a component or flow, which signals the element emits, how an incident is detected and handled and by whom, and its capacity and availability needs, in a
   round of its own. The answers become requirements (6); the resolution template does not change.
9. **Bootstrap suggests it.** `/aia:bootstrap` suggests `operations` as a discipline and does not add it by default.

## Considered Options

- **Operations as an approver of decisions**: every decision on a handed-off element would wait for a team that
  segregation of duties may keep off GitHub.
- **Operations as a role of its own**: it is consulted on the same topics, in the same ways, as any expert.
- **A separate consultation mechanism**: the roster, labels and facilitators already do this for disciplines.
- **Tracked consultation and implementation approval**: more machinery than the methodology needs, and the
  implementation lives outside the instance.
- **A new operational requirement type**: a second kind of requirement with no different handling.

## Consequences

- `approversOf` and the issue-label approvals in `/aia:verify` skip the disciplines in `review.consulted_only`, and an approval by the
  lead architect satisfies every approval of a decision, unless `review.lead_self_approval` is `false` and the lead
  architect claimed it (AIA-W005 is unchanged otherwise).
- "Discipline expert" is "expert" in the glossary and the docs. The `discipline::` labels and `roles.disciplines` in
  `aia.json` keep their names.
- Role names in ADR-6, ADR-7, ADR-9 and ADR-12 are renamed by #59; the user guide pages follow in #66 and its siblings.
