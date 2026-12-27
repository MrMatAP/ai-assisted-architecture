---
id: ADR-6
date: 2026-12-27
issue: 6
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# Spec sources hold only what cannot be derived, and the build keeps published specs in step

Every component and every flow has an engineering spec. Its source in git holds only what cannot be derived from the
model and the ADRs: user stories, requirements with success criteria, failure handling and notes. Everything else is
generated when the spec is rendered. A flow spec carries the end-to-end requirements that no single component owns,
and component requirements trace to the flow requirements they satisfy. Once a hand-off pull request merges
(ADR-12), `aia-build` publishes the rendered spec as an `eng-spec` issue and from then on keeps the issue in step with
its source.

## Sources

- `docs/specs/components/<unique-id>.md` and `docs/specs/flows/<unique-id>.md`, named after the element's unique id.
  External systems and actors have no spec.
- The decision that introduces a component or flow creates its spec source as a placeholder. A missing spec source is
  a discrepancy; an empty one is only reported when hand-off readiness is checked.
- Format:

  ```markdown
  ---
  id: checkout                  # the model element's unique id
  kind: component               # component | flow
  owners:                       # filled in at hand-off (ADR-9)
    engineering: null
    runtime: { ops_team: null, ops_head: null, hotline: null }
  ---

  ## User stories
  - **US-1** As a customer, I want to pay by card, so that I can complete my order.
    - *From:* #42

  ## Requirements
  - **R-1** Card payments are authorised before an order is accepted.
    - *Success:* 99.9 % of authorisations complete within 800 ms at peak load.
    - *From:* ADR-31
    - *Satisfies:* order-placement/R-2

  ## Notes
  ```

  A flow spec has the same format with `kind: flow`, adds a **Failure handling** section (retries, compensation,
  timeouts) and holds the end-to-end acceptance criteria and budgets, such as an end-to-end latency or "no order is
  lost", in its requirements.
- `US-n` and `R-n` are numbered per spec and never reused, so they are referenced as `<id>/R-n` from anywhere,
  including engineers' own backlogs.
- User stories are confirmed in the resolution comment of the grilling issue that adds the behaviour, then copied into
  the spec source with `*From:* #<issue>`. Every requirement names the ADR it came from.

## Rendered specs

Generated, never written into the source: the excerpt of the internal architecture diagram with the element
highlighted; for a component, the flows it takes part in with its own steps highlighted and the flow requirements that
fall to it; for a flow, its steps, participating components and interfaces, and for each requirement the component
requirements that satisfy it; interfaces and boundary relationships; applicable controls and discipline labels; the
ADRs that concern the element; the owners.

## Checks

`aia-verify` reports a missing spec source, a user story without a resolved issue, a `From` pointing at an ADR that
does not exist or does not concern the element, a `Satisfies` pointing at a requirement that does not exist, and a flow
requirement that no component requirement satisfies.

## Publication

- After a hand-off pull request merges (ADR-12), `aia-build` publishes the rendered spec once, as an issue labelled
  `eng-spec` and with the element's component and flow labels, assigned to the engineering owner, with a footer
  linking the source path and the commit it was rendered from. A flow spec's engineering owner is whoever owns its
  end-to-end verification. Component spec issues link to the issues of their flows.
- After a merge that changes a handed-off rendered spec, `aia-build` rewrites the issue body and comments with what
  changed (requirements added or altered, flows joined or left), notifying the engineering owner. This is a side
  effect on the repository, like label sync; the outputs stay deterministic.
- The issue body belongs to the methodology: a hidden hash reveals edits, which the build reports in its comment and
  overwrites. Engineers discuss in comments; changes go through a normal issue and decision.
- Engineers keep their backlog in their own repositories, referencing the `eng-spec` issue and requirement ids. The
  methodology does not manage it.

## Considered Options

- **Specs per component only**: end-to-end budgets and acceptance criteria would have no home.
- **Generated sections inside the source between markers**: AI drafting and the build would edit the same file.
- **Updating published issues by hand through `aia-handoff`**: issues would drift from their sources.
- **Writing user stories only in the pull request**: they would bypass the participants who own them.
