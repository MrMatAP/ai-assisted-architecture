---
id: ADR-100
date: 2026-12-31
issue: 100
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# Narrative agents get the style from the calling skill, and `/aia:catchup` reviews narrative

ADR-58 puts `NARRATIVE-STYLE.md` beside `RULES.md` at the plugin's root, where the agent definitions told the agents
to look. But the Agent Skills format resolves bundled files relative to the skill's own folder and promises nothing
outside it (ADR-77), and no skill shipped the style or passed its path. This amends ADR-24, ADR-58, ADR-77 and the
`/aia:catchup` specification by prose, and does not supersede them (ADR-4).

## Decisions

1. **The calling skill carries the style.** Every skill that calls a narrative agent ships
   `references/NARRATIVE-STYLE.md` and `references/RULES.md`, and passes both paths, as `<skill>/references/…`, in
   its brief to the agent. The packaging step copies them from the plugin's root, as it does for `RULES.md` (ADR-77).
   A packaging test checks that every skill naming a narrative agent ships both.
2. **The agents rely on the brief.** The agent definitions say that the calling skill gives them the two paths. When a
   brief names no style file, the agent says so at the top of its report and does not guess a path.
3. **`/aia:catchup` reviews narrative too.** When its merge of `main` changes narrative files (`docs/arc42/`), for
   example by resolving a conflict, `/aia:catchup` has `aia-narrative-reviewer` review them, as `/aia:verify` does for
   a branch (ADR-68). Its findings are advice and never block (ADR-7).

## Considered Options

- **A path to the plugin's root**: no agent variable names it in all three packagings, and the shared `SKILL.md` files
  name no agent's variables (ADR-77).
- **Embedding the style in the agent definitions**: the style would live in both agent definitions, two sources to keep
  in step, not one file (ADR-58).
- **An instance-owned or layered style**: a separate question, tracked in #107. This decision ships the methodology's
  style only.

## Consequences

- `/aia:start`, `/aia:verify` and `/aia:catchup` carry `references/NARRATIVE-STYLE.md` and `references/RULES.md`.
- In the test drive (#42) the writer reported "no NARRATIVE-STYLE.md or RULES.md to follow". Narrative drafted or
  reviewed before this release was not held to the style; re-running `/aia:verify` on a branch reviews it again.
- `docs/user-guide/concepts.md` and `docs/user-guide/reference.md`, which describe the narrative agents, should say
  that the skills pass the style to them. They are left out of this change while the user guide is under review.
