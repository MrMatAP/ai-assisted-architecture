---
id: ADR-165
date: 2027-01-02
issue: 165
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# An external system's published contract needs no proposal, a contract may be prose, and a proposal is handed over to be realized

ADR-161 asked every boundary relationship for a Contract Proposal in OpenAPI or AsyncAPI. An external system that
already publishes its contract then needed an invented copy that drifts from the original, and a contract with no
machine-readable form, such as a mail relay, could not be proposed at all. It also left the format to `/aia:start`,
after the grilling, where the experts who know it are no longer asked. This amends ADR-161 by prose and supersedes
none of its decisions (ADR-4).

## Decisions

1. **A realization is enough at an external end.** A relationship one of whose ends is external (ADR-10: a node with
   `metadata.external`, or a system in no component), in either direction, may carry only `metadata.realization`.
   That satisfies readiness criterion 5, AIA-E018 and AIA-W010. The external system owns the contract, so a webhook
   it sends needs no rule about direction.
2. **A proposal stays possible there.** The instance may propose a contract for an external end in
   `drafted/contracts/<external-id>/`, when none is published or when it defines the contract itself. It is checked as
   any proposal, and a realization added later is shown next to it.
3. **Prose contracts.** `drafted/contracts/<provider-id>/<name>.md` is a third proposal format, for any relationship.
   AIA-W013 checks only that it is not empty.
4. Between the instance's own components a proposal is still required, in any of the three formats.
5. **The *Contracts* table** shows a realization without a proposal as *Published by the provider*, with the external
   end as provider, one row per realization URL.
6. **The grilling settles each boundary contract.** For every boundary relationship a ticket introduces or changes,
   `/aia:discover` asks for its protocol, who defines its contract, its format and, for an external contract, the URL
   where it is published, each with a recommendation, and records the answers in **Decision**. `/aia:start` follows
   them; where the resolution is silent, it proposes the protocol and the format for the participant to confirm. An
   open contract does not hold up the grilling, and AIA-W010 still warns.
7. **The proposal is a hand-over.** A proposal is what the architecture hands to the engineer, who may depart from it
   when realizing it, with no challenge and no change to the proposal. A challenge (ADR-76) is needed only for a change
   that alters the architecture: the protocol, the owner of the contract, or the relationship. This replaces ADR-161
   decision 6, under which any disagreement with a proposal was a challenge.

## Considered Options

- **A direction rule, the destination provides:** a webhook sent by an external system inverts it, and the external
  system defines that contract either way.
- **A proposal copied from the published contract:** it drifts from the original and says nothing the URL does not.
- **Prose only as a note next to an OpenAPI stub:** a relay or a file drop has no operations to put in the stub.
- **Keeping the proposal in step with the realization:** the architecture's intent would be rewritten by every
  implementation detail.

## Consequences

- The checks, readiness criterion 5, AIA-W010, AIA-W013 and the *Contracts* block change, as do `/aia:discover`,
  `/aia:start` and their specifications, the glossary, *Concepts* and the *Engineer* page.
