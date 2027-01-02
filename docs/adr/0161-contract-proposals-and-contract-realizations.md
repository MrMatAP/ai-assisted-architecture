---
id: ADR-161
date: 2027-01-02
issue: 161
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# A relationship's contract is a Contract Proposal in `drafted/contracts/`, and engineering adds its Contract Realization later

Hand-off requires every boundary relationship to carry a `metadata.specification` reference (ADR-12 criterion 5,
ADR-98), but nothing said what the reference may be, where its document lives or whether it resolves. An instance
invented a folder, referenced documents that never existed, and every check passed. When the architecture is designed,
the component and the repository that will realize its contract do not exist yet, so a URL cannot be required; a
proposal can. This amends ADR-12, ADR-98 and ADR-106 by prose and supersedes none of them (ADR-4).

## Decisions

1. **Contract Proposal.** The instance holds one proposal per contract, an OpenAPI or AsyncAPI document at
   `drafted/contracts/<provider-id>/<name>.openapi.yaml` or `.asyncapi.yaml`, under the id of the component that
   offers it. The major version lives inside the document. Relationships that share a contract name the same file in
   `metadata.specification`, which keeps its name. This adds `drafted/contracts/` to the layout of ADR-106.
2. **Drafting.** When `/aia:start` adds or changes a boundary relationship, it asks for the protocol (ADR-98) and
   drafts the proposal as a skeleton from the decision; the participant confirms it like any drafted file.
3. **Contract Realization.** Once engineering publishes the implemented contract, its URL goes in
   `metadata.realization`, an `https://` URL. Adding or changing either reference is not a structural change: a
   realization is one line through `/aia:fix`.
4. **Rendering.** A generated block, `<!-- aia:contracts -->`, lists the contracts with their provider, a link to the
   proposal, the relationships that name it, and the realization or *Not yet provided*. It follows the black-box table
   in §5, and each component's engineering spec lists the contracts at its boundary. The build links to the proposal
   and copies nothing into `generated/`; the assembled CALM keeps both fields.
5. **Checks.**
   - **AIA-E018** (deferrable): a `metadata.specification` that is a URL, lies outside `drafted/contracts/` or names
     no file, and a `metadata.realization` that is not an `https://` URL. The target of a realization is not checked.
   - **AIA-W013**: a file under `drafted/contracts/` that does not parse as YAML, whose top-level `openapi` or
     `asyncapi` key does not match its extension, or that has neither extension. There is no full schema validation:
     a proposal is a sketch.
   - ADR-12 criterion 5 reads: every interface at its boundary has a protocol and a specification reference that
     resolves to its Contract Proposal. AIA-W010 is unchanged.
6. **After hand-off** the proposal stays as the architecture's intent. An engineer who disagrees with it challenges
   the spec (ADR-76); once it exists, the realization is the working contract, and the proposal is not kept in step
   with it.
7. **Migration.** No upgrade step: AIA-E018 names every reference that does not resolve, and each instance fixes its
   own through a ticket.

## Considered Options

- **A URL only, into the component's repository:** the repository does not exist while the architecture is designed,
  so the reference could never be checked and would stay empty until hand-off.
- **`src/contracts/`:** a proposal is drafted by `/aia:start` from a decision and corrected by people, which is what
  `drafted/` is for.
- **The realization in a narrative tag:** only the chapter holding the tag would know it; in the model, one value
  feeds §5, the engineering spec and CALM.
- **Full OpenAPI or AsyncAPI validation:** every unfinished sketch would become a finding.

## Consequences

- `/aia:start`, the verify and hand-off specifications, the glossary (Contract Proposal, Contract Realization) and the
  user guide (Concepts, Engineer, Reference) change, and `docs/findings.md` lists AIA-E018 and AIA-W013.
- Instances whose references do not resolve get AIA-E018 on upgrade, as a warning while the pull request does not
  touch them.
