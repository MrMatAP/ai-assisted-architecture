---
id: ADR-75
date: 2026-12-28
issue: 75
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# The methodology is agent-neutral, and the plugin is one packaging of its skills

The methodology is meant to be usable with other agents, but its guide, README and several ADRs name one product.
Grilling is described as happening in that product, and its install steps are written into the guide. The skills are
defined by what they do, so only their packaging belongs to a product. This amends ADR-5, ADR-11, ADR-23, ADR-24 and
ADR-58 in wording, not in decision.

## Decisions

1. **Neutral wording.** The methodology describes grilling and the workflow in agent-neutral terms: a participant is
   grilled either through an agent on the git repository that holds the architecture, or on an issue with the help of
   a facilitator.
2. **Where a product is named.** Only where the text is specific to it: the plugin packaging (`plugins/aia/`,
   `.claude-plugin/`), the install steps, and the settings file in which an instance pins the plugin.
3. **Reading older ADRs.** In ADR-5, ADR-11, ADR-23, ADR-24 and ADR-58, read a product name as "the agent".
4. **Source of truth.** The specifications in `docs/skills/` define each skill; the files in `plugins/aia/skills/` are
   its packaging for one agent.
5. **Wording only.** Packaging the skills for another agent is a separate issue, deferred until the functionality of
   the methodology is complete (#77).

## Considered Options

- **Superseding the older ADRs**: it would withdraw decisions that stand, to change words.
- **Packaging for other agents now**: it would hold back the role work for a need nobody has yet.
- **Leaving the product name where it is**: it makes the methodology look like a feature of one tool.

## Consequences

- The README, the user guide, the glossary and `docs/skills/` are reworded; the install steps and the plugin files keep
  the product name.
- The Expert page and the other role pages use the neutral wording from the start.
