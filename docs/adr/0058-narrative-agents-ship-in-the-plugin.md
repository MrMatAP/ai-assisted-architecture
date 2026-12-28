---
id: ADR-58
date: 2026-12-28
issue: 58
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# Narrative agents and their style ship in the plugin, and instances use them through the pinned release

Narrative documentation, the Arc42 sections of ADR-13 and the user guide, is drafted by AI and written by participants
alike, and it must read the same either way. The style and the two agents that apply it, `aia-narrative-writer` and
`aia-narrative-reviewer`, therefore live in the `aia` plugin (`plugins/aia/`: the agents in `agents/`, the style file beside `RULES.md`) and not in each instance. An
instance gets them with the methodology release it pins (ADR-5, ADR-23), so improving the style reaches every instance
by an upgrade and no instance holds a copy.

## The agents

- `NARRATIVE-STYLE.md` is the one style file. It sets the grounding rules (self-contained pages, every claim traceable
  to a source, current ADRs only, glossary terms, no restating), the audience and structure, the voice, the callouts,
  tables and graphics, and the format of a review report.
- `aia-narrative-writer` drafts narrative from the current ADRs, the model, the skill specifications and the glossary.
  An ADR that another lists under `supersedes`, and a withdrawn one, is never a source (ADR-4). It writes only narrative
  paths.
- `aia-narrative-reviewer` is read-only. It reviews any narrative, whether an agent or a participant wrote it, against
  the style and the sources. Its findings are advice and never block a merge (ADR-7).

## Considered Options

- **Copy the agent definitions into each instance**: the style forks the moment the methodology improves it, and every
  instance would carry files it must keep in step.
- **Instance-owned style, written during bootstrap**: gives each instance its own voice, at the price of the same
  drift, and puts methodology rules, such as self-containment and traceability, in files that participants may edit.
- **Embed the style in each skill that drafts narrative**: the style is then repeated in every skill, and the reviewer,
  which no skill runs, has no home.
- **A separate package for the agents**: one more thing to pin and release, with nothing the plugin does not already
  provide.
- **One agent that both writes and reviews**: an author does not review their own work well, and narrative that
  participants write themselves would have no reviewer.

## Consequences

- The instance's pin of the methodology release also pins the style and the agents. Upgrading with `/aia:bootstrap`
  moves them together with the tooling and the skills.
- An instance that needs a different voice, for example a tone that matches its branding, defines its own agent of the
  same name in `.claude/agents/`. Whether it takes precedence over the plugin's follows how Claude Code resolves agent
  names, which the first instance to use it must confirm.
- The methodology uses the same agents for its own user guide.
- No skill calls the agents yet. Calling the writer from `/aia:start` and the reviewer from `/aia:verify` as its AI
  advice are separate decisions, each of which amends ADR-24.
- Changing the style changes how every instance's narrative is drafted and reviewed, so a change to
  `NARRATIVE-STYLE.md` goes through a decision like any other methodology change.
