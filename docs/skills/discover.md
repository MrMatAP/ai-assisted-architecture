# `/aia:discover`

## Purpose and who uses it

Runs Discovery (ADR-11):
- **The lead architect** charts the root map, or a sub-map, and adds a single ticket to a map once it is charted
  (#103).
- **Any participant** takes a named ticket, or the next ticket on the frontier, and grills it to a resolution.

The skill is the methodology's own adaptation of wayfinding, grilling and domain modelling.

## Preconditions

Any branch; it changes no files in the repository. The issue tracker is the instance's GitHub repository.

## Reads

- The map: destination, decisions so far, fog.
- The ticket and the tickets related to it.
- The model, ADRs, `GLOSSARY.md` and `aia.json` roster.
- On `aia:on-issue` tickets, the comments since the last round.
- `build/grilling/<issue>.md` when resuming.

## Writes

- **On GitHub:**
  - the claim (the participant as assignee)
  - the taxonomy labels, with proposed labels in the brand's colour (`aia label propose`), and `discipline::<d>` for
    every discipline whose experts were asked or answered, so they are among the people concerned (#147)
  - for `aia:on-issue` tickets, the rounds as comments
  - the resolution comment (template of ADR-11)
  - the map line
  - new tickets and their blocking links
  - fog graduated or ruled out of scope
- **Locally:** `build/grilling/<issue>.md`, which git ignores, holding the rounds and answers so far.

No ADR and no model change: those come with `/aia:start`. The one exception is the root map's §1 Introduction and
Goals: when it has no narrative yet, the narrative writer drafts it from the map's **Destination**, and it is raised on
`aia/fix-introduction-and-goals` in a pull request of its own (ADR-106).

## Asks

Numbered rounds, a recommendation per question, every question worded so that "yes" accepts it. It asks whether to
grill on the issue (`aia:on-issue`) only when the participant raises it. On an on-issue ticket, it asks who answered
when a comment carries an "On behalf of" statement it cannot match to the roster.

For every boundary relationship the ticket introduces or changes, it asks for the protocol, who defines the contract, its
format (OpenAPI, AsyncAPI or prose) and, for an external contract, where it is published, and records what they
settle in **Decision** (ADR-165). Its recommendations follow the contract rules, which the skill states: proposals in
`drafted/contracts/<provider-id>/` as OpenAPI, AsyncAPI or prose, and a published external contract's URL in
`metadata.realization`, never in `metadata.specification` (#170), and a departure from a proposal needs no challenge
(#172). A posted round is corrected by a comment that names the questions it replaces; a posted resolution by a
complete new one whose note sits under its heading (#174), which `/aia:start` reads as the latest and which is confirmed again (#172).

On a ticket about a component or flow it also asks, in a round of its own, the operability questions (ADR-71): the
signals the element emits, how an incident is detected and handled and by whom, and its capacity and availability needs.
The answers become requirements with success criteria. Operations is consulted through the `discipline::operations`
label; the grilling does not wait for it.

## Refuses or stops when

- The checkout is behind `origin/main`, or is neither `main` nor a branch of the ticket: it offers to switch or
  fast-forward, and changes nothing without confirmation (#146).
- The ticket is claimed by someone else.
- It is asked to answer its own questions: a grilling resolves only with the human.
- The participant does not confirm the shared understanding: nothing is recorded.
- A question is disputed between experts concerned after a further round: it mentions the lead architect to decide,
  and posts no resolution until they have; their decision goes into the resolution's **Dissent** (ADR-119).

## Runs

`gh issue`, `gh api` (sub-issues, dependencies), `aia verify` to check proposed element ids against the model.

## Leaves behind

A resolved ticket (resolution comment, map line), the next tickets, and an empty or deleted `build/grilling/<issue>.md`.
The ticket is closed later, when the decision's pull request merges.
