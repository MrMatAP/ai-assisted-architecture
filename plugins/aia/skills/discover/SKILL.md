---
name: discover
description: Run Discovery for an AI-Assisted Architecture instance. Chart the root map or a sub-map, or add one ticket to a map (lead architect), or take a named ticket or the next ticket on the frontier and grill it to a resolution comment, locally or on the issue. Use for "chart the map", "add a ticket to map N", "next ticket", "grill issue N", or resuming an interrupted grilling.
---

# /aia:discover

Specified in `docs/skills/discover.md` of the methodology (ADR-11, ADR-24). Read `<skill>/references/RULES.md`
first, where `<skill>` is the folder of this file. Adapted from Matt Pocock's wayfinder, grilling and domain-modeling skills (MIT, see
`<skill>/references/NOTICE.md`).

This skill changes **no files in the repository**: no ADR, no model change. Those come with `/aia:start`. It writes to
GitHub and to `build/grilling/<issue>.md`, which git ignores.

## Before anything

`git fetch --prune origin`. **Stop** and offer to fix it, never changing the checkout without confirmation (#146),
when the checkout is behind `origin/main` or is neither `main` nor a branch of the ticket in hand: offer
`git switch main` and `git pull --ff-only`, or `/aia:catchup` on the ticket's own branch. The model, the ADRs and
the pinned tooling are read from the checkout, so a stale one grills and drafts against an old architecture.

## Vocabulary

- **Map**: an issue labelled `wayfinder:map`. The root map is "Map: <system> architecture", with the destination
  "every component and flow ready for hand-off". A sub-map is a child of the root map, created only when the lead
  architect decides a component's or flow's questions no longer fit on the root.
- **Ticket**: a sub-issue of a map, labelled `wayfinder:research`, `wayfinder:prototype`, `wayfinder:grilling` or
  `wayfinder:task`, plus taxonomy labels (`component::`, `flow::`, `external::`, `actor::`, `discipline::`). Never a
  triage label.
- **Frontier**: the open, unassigned tickets of a map whose blockers are all closed.
- **Resolved**: the ticket has a resolution comment and its line is on the map. **Closed**: later, when the decision's
  pull request merges.

## GitHub operations

With `{repo}` from `gh repo view --json nameWithOwner --jq .nameWithOwner`:

- A map's tickets: `gh api repos/{repo}/issues/<map>/sub_issues --paginate`.
- Add a ticket to a map: `gh api repos/{repo}/issues/<map>/sub_issues -F sub_issue_id=<ticket's id, not number>`.
- A ticket's blockers: `gh api repos/{repo}/issues/<n>/dependencies/blocked_by`. Block a ticket:
  `gh api repos/{repo}/issues/<n>/dependencies/blocked_by -F issue_id=<blocker's id>`.
- Claim: `gh issue edit <n> --add-assignee @me`. Labels: `gh issue edit <n> --add-label <label>`.

## Chart a map (lead architect)

1. Refuse unless the current user is `roles.lead_architect` in `aia.json`.
2. Read the model (`drafted/model/`), the ADRs, `GLOSSARY.md` and the roster. Name the **destination** with the lead
   architect; for the root map it is fixed.
3. Grill **breadth-first** across the system: the components, flows, external systems and actors in view, and the open
   questions per discipline. Numbered rounds, a recommendation per question.
4. Create the map (`gh issue create --label wayfinder:map`) with the sections **Destination**, **Notes**, **Decisions
   so far** (empty), **Not yet specified** (the fog) and **Out of scope**.
5. Create the tickets you can phrase sharply now, as sub-issues with their type and taxonomy labels. Propose labels for
   elements that do not exist yet with `aia label propose <kind>::<slug>`, which takes the colour from `brand.json`.
   Wire the blocking links in a second pass, once every ticket has an id.
6. **Root map only: §1 Introduction and Goals** (ADR-106), when `src/architecture/01-introduction-and-goals.md` has no
   narrative yet. Have the `aia-narrative-writer` agent draft it from the map's **Destination** and **Notes**. Its
   brief names the map, the file, and the paths of `<skill>/references/NARRATIVE-STYLE.md` and
   `<skill>/references/RULES.md`. Show the draft; once the lead architect confirms it, commit it on
   `aia/fix-introduction-and-goals` and raise it with
   `/aia:merge --description "Introduction and goals from the root map"`, in a pull request of its own.
7. Stop. Charting resolves no ticket.

## Add a ticket to a map (lead architect)

For "add a ticket to map #<n>", when one question is new and the map is otherwise current.

1. Refuse unless the current user is `roles.lead_architect` in `aia.json`, and unless #<n> carries `wayfinder:map`.
2. Read the map body and its tickets' titles. Phrase the ticket sharply with the lead architect in one round: its
   title, question, type and taxonomy labels, and which tickets block it or it blocks. Refuse a duplicate of an open
   ticket on the map; offer to name that one instead. An existing issue may be attached instead of a new one.
3. Create it (`gh issue create`) with its labels, proposing labels for elements that do not exist yet as in charting,
   add it as a sub-issue of #<n>, and wire its blocking links.
4. If the ticket comes out of the fog, move its line from **Not yet specified** in the map body; change nothing else
   in the map. Stop: adding a ticket resolves nothing.

## Work a ticket (any participant)

1. **Choose.** The ticket the participant names, or the first ticket on the frontier of the map they name (the root
   map by default). Refuse a ticket assigned to someone else. **Claim it first**: assign the participant.
2. **Load.** The map body (not every ticket), the ticket, the tickets it names, the elements its labels point to, the
   ADRs that concern them, `GLOSSARY.md`, the roster.
3. **Resume** if `build/grilling/<issue>.md` exists: show where it stopped and continue from the next round.
4. **Resolve by type:**
   - `wayfinder:grilling`: grill (below).
   - `wayfinder:research`: investigate primary sources and write findings to a `research/<slug>` branch that is pushed
     but never merged; link it from the ticket.
   - `wayfinder:prototype`: build a cheap, throwaway artefact on a `prototype/<slug>` branch and grill on it.
   - `wayfinder:task`: do it, or give the participant a checklist; record what was done.
5. **Grill.** Map the questions as a design tree and ask its frontier in **numbered rounds**, each question with a
   recommendation, worded so that "yes" accepts it. Look facts up yourself; ask only for decisions. Challenge terms
   against `GLOSSARY.md` and propose precise ones. Invent concrete scenarios at the edges. Check proposed element ids
   against the model: kebab-case, unique across nodes, relationships and flows. **Never answer your own questions.**
   **Boundary contracts** (ADR-165). For every relationship at a component's boundary that the ticket introduces or
   changes, ask in one round, each with a recommendation: its protocol; who defines its contract, the instance or an
   external party; its format, OpenAPI, AsyncAPI or prose; and for an external contract, the URL where it is
   published. Record what they settle as Decision points, such as "`lending-uses-membership`: HTTPS, defined by
   membership, OpenAPI". The grilling does not wait for an answer: an open contract is left for `/aia:start`.
   Recommend within these rules (ADR-161, ADR-165), and say them where a question needs them:
   - A contract the instance defines is a **Contract Proposal** at `drafted/contracts/<provider-id>/<name>` with
     `.openapi.yaml`, `.asyncapi.yaml` or `.md` (prose, for a contract with no machine-readable form);
     `metadata.specification` names that path. The provider is the component that offers the contract; relationships
     that share a contract name the same file.
   - A relationship with an external end (a node with `metadata.external`, or a system in no component), in either
     direction, needs no proposal when the external party publishes its contract: its `https://` URL goes in
     `metadata.realization`. A URL never goes in `metadata.specification`.
   - Between the instance's own components a proposal is required. It is what the architecture hands to the engineer,
     who may depart from it when realizing it, with no challenge and no change to the proposal. A challenge (ADR-76)
     is needed only for a change that alters the architecture: the protocol, the owner of the contract, or the
     relationship. Never make a departure itself a challenge.
   **Operability.** On a ticket about a component or flow, ask these in a round of their own before resolving, each
   with a recommendation, and record what they settle as requirements with success criteria (ADR-71): which signals
   the element emits (logs, metrics, traces); how an incident is detected and handled, and by whom; its capacity and
   availability needs. Operability matters to every expert, Operations most (the `discipline::operations` label), but the grilling
   does not wait for an answer.
   After every round, append the questions, the answers and what they settled to `build/grilling/<issue>.md`, so an
   interrupted grilling can resume.
   **Discipline labels.** When a round puts questions to a discipline's experts, or an answer comes from a roster
   member of a discipline (directly or `**On behalf of:**`), add `discipline::<d>` to the ticket if it is missing. Its
   experts are then among the people concerned: mentioned by `aia-notify`, asked to confirm, and asked to approve the
   decision (ADR-9, #147).
   **Disputes** (ADR-119). When experts concerned answer a question differently, ask one further round aimed at
   converging. If they still differ, mark the question *disputed* in `build/grilling/<issue>.md` with each position,
   who holds it and their reason, and mention the lead architect on the issue to decide. Post no resolution while a
   question is disputed. The lead architect's decision settles it, even when they hold one of the positions, and goes
   into **Dissent**.
6. **On the issue** only when the participant asks for it: add `aia:on-issue`, post each round as a comment, and read
   the replies since the last round before the next. A reply that starts with `**On behalf of:** <name> (<discipline>)`
   counts as that person's answer; if the name matches no roster entry, ask the participant who answered. Taxonomy
   labels added there mention the people concerned through `aia-notify`.
7. **Confirm** the shared understanding with the participant. Without confirmation, record nothing.
   **Correcting what is posted** (#172). To correct a posted round, post a correction that names each question it
   replaces ("replaces Q1") and restates it; the rest of the round stands. To correct a posted resolution, post a
   complete new resolution comment: it starts with `## Resolution`, and the line right under that heading, before
   `### Decision`, says what changed and why (#174). `/aia:start` reads the latest comment that starts with the
   heading, so a note above it would hide the correction. Ask the people concerned to confirm it again; their confirmation of the earlier one does not carry over.
8. **Record**:
   - The resolution comment, exactly in this form:

     ```markdown
     ## Resolution
     ### Decision
     1. <point>. <its rationale in one sentence>
     ### Elements
     - introduces: <ids, or proposed labels>
     - changes: <ids>
     - removes: <ids>
     - concerns: <ids>
     ### User stories
     - As a <role>, I want <capability>, so that <benefit>.
     ### Alternatives
     - <alternative>: <why rejected>
     ### Follow-ups
     - #<n> <title>
     ### Contributors
     - @<login>, @<login> (<a note, such as the role>), or <name> (via @<facilitator login>); one person per line
     ### Dissent
     - @<login or name> (<discipline>): <position>, because <reason>. Settled by the lead architect: <decision>, because <why>.
     ```

     **Dissent** is optional: one entry per position the lead architect settled against, and "(a party)" after
     "the lead architect" when they held one of the positions.

     Leave a section with "None" rather than dropping it. Terms the grilling settled go into **Decision** as
     "Term *X*: definition", for `/aia:start` to add to `GLOSSARY.md`. Before posting, write it to
     `build/grilling/<issue>-resolution.md` and run `aia resolution build/grilling/<issue>-resolution.md`: it must
     report no problems, because `/aia:start` reads it the same way.
   - The taxonomy labels of every element in **Elements** on the ticket, and `discipline::<d>` for every discipline
     that was asked or answered; check both before posting the resolution.
   - The map line under **Decisions so far**: `- [<ticket title>](<url>): <one-line gist>`. Edit the map body; never
     restate the decision there.
   - New tickets the answer surfaced (create, then wire blocking), fog that became specifiable (graduate it into
     tickets and remove it from **Not yet specified**), and tickets now beyond the destination (close them and add a
     line under **Out of scope**).
   - Ask the approvers and experts concerned (ADR-9) to confirm with a 👍 or a reply, or to object with a reply that
     starts with `**Objection**` and gives the reason (ADR-119).
9. **Clean up**: delete `build/grilling/<issue>.md` and the resolution draft. Leave the ticket **open**; tell the participant that
   `/aia:start <issue>` drafts the decision.

One ticket per session, except research tickets.
