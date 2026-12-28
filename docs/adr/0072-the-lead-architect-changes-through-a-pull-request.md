---
id: ADR-72
date: 2026-12-28
issue: 72
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# The lead architect changes through a pull request that the outgoing or the incoming lead architect approves

The lead architect is the fallback for every role and may override approvals (ADR-71), so who holds the role matters
more than any other entry of `aia.json`. Until now it was an edit of `roles.lead_architect`, and `/aia:bootstrap`
recommended the current user even on an existing instance. A handover is an ordinary pull request, checked the way
approvals are (ADR-9): lightly by default, strictly when review is enforced. This amends ADR-9 and ADR-23.

## Decisions

1. **A handover is a pull request.** It changes `roles.lead_architect` in `aia.json`. It needs no issue and no ADR of
   its own.
2. **Verify detects it.** `/aia:verify` compares the lead architect on the base branch with the one on the pull
   request. When they differ, it applies the check below.
3. **Enforcement off (default).** An approval by either the outgoing or the incoming lead architect is enough, so
   self-promotion is possible. Without either, `/aia:verify` reports a warning.
4. **Enforcement on (`review.enforce`).** Both the outgoing and the incoming lead architect must approve, and a
   missing approval is an error. Self-promotion is then blocked, because the outgoing lead architect must also
   approve.
5. **A finding code of its own.** AIA-W005 is raised per changed ADR, and a handover has none, so the check has its
   own code: a warning that becomes an error with enforcement.
6. **An unreachable outgoing lead architect is not modelled.** Repository administrators decide under the repository's
   own rules, the boundary ADR-9 draws.
7. **One holder.** `roles.lead_architect` stays a single login. Deputies and co-leads are out of scope.
8. **Bootstrap.** On an existing instance `/aia:bootstrap` defaults the lead architect to the configured value, not the
   current user. A change is explained as a handover, written on the bootstrap branch, and approved on the pull
   request as in 3 or 4.
9. **Nothing migrates.** Claimed issues stay with their claimants, earlier deferrals and approvals stay valid, pending
   approvals are evaluated against the new lead architect from the merge, and the root map is unchanged.

## Considered Options

- **A decision with an ADR**: nothing architectural is decided; git history and the pull request are the record.
- **Always both approvals**: blocks a small instance where one person holds every role.
- **A way around an unreachable outgoing lead architect**: entitlements are managed outside the methodology.
- **A deputy or co-lead**: a different problem, and one that can wait.

## Consequences

- `/aia:verify` gains a finding for a handover without the required approvals, and the specifications of `/aia:verify`
  and `/aia:bootstrap` change.
- The glossary gains "Handover".
- The Lead architect page of the user guide gives the incoming lead architect a checklist: review the root map, the
  open deferrals and the unclaimed tickets.
