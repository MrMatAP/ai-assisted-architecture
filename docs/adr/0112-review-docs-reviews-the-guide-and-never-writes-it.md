---
id: ADR-112
date: 2027-01-01
issue: 112
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# `/review-docs` reviews the user guide and the README, and never writes them

ADR-61 gave the methodology repository a local skill, `/update-docs`, that drafts changes to the user guide and the
README with `aia-narrative-writer` and commits the pages the maintainer accepts. The maintainer writes the guide and the
README and wants the skill to review them. This amends ADR-61, decisions 1, 3 and 4 and its consequences, by prose, and
does not supersede it (ADR-4).

## Decisions

1. **Renamed.** The skill is `/review-docs`, in `.claude/skills/review-docs/SKILL.md`, named like
   `aia-narrative-reviewer`, which it calls. It stays local to the methodology repository and is never shipped
   (ADR-61, decisions 1 and 2).
2. **Review only.** `/review-docs` changes no file, and never commits, pushes or merges. It does not call
   `aia-narrative-writer`.
3. **Two scopes.**
   - **By default, the branch.** It builds the touch list of ADR-61 decision 4 from `git diff origin/main...HEAD` over
     `docs/adr`, `docs/skills`, `GLOSSARY.md`, `packages/aia` and `plugins/aia`, and reviews the pages the list reaches
     together with the pages the branch changes under `docs/user-guide/` and `README.md`. It stops on `main`, or
     when the branch changes none of those paths.
   - **`--all`.** It reviews the whole user guide and the README, on any branch, `main` included.
   - Uncommitted changes do not stop it; it reviews the working tree.
4. **Two reviews of each page.**
   - **Narrative:** `aia-narrative-reviewer`, briefed with the plugin's `NARRATIVE-STYLE.md` and `RULES.md`
     (ADR-100). Its findings are reported as it gives them.
   - **Semantic:** whether the page contradicts a current ADR, a skill specification or the glossary. For example, it
     describes behaviour that an ADR changed or superseded, names a configuration key, finding code, label, branch or
     skill that does not exist or means something else, or uses a term against its glossary entry or one of its _Avoid_
     words as a term. Each finding names the ADR, specification or glossary entry the page clashes with.
5. **A report in the session.** Findings are grouped by page, each with a line reference, the current text and a
   suggested fix, in the severities of `NARRATIVE-STYLE.md`. No findings file is written and nothing is posted.
6. **`npm test` as a check.** The skill runs `npm test` and reports the failures of `test/docs.test.mjs` as findings.
   It fixes nothing.

## Considered Options

- **Keep drafting and add a review mode**: two behaviours in one skill, and the drafting path is the one the maintainer
  does not want.
- **Keep the name `/update-docs`**: the name promises a change the skill no longer makes.
- **Name it `/critique-docs`**: harder to type, and out of step with `aia-narrative-reviewer`.
- **Write the findings to a file or post them on the pull request**: a file is one more thing to ignore or commit by
  mistake, and posting needs a pull request and adds noise to it. Narrative review in CI stays an open gap (#79).

## Consequences

- The maintainer writes every change to the guide and the README, and runs `/review-docs` before the pull request.
- The README's section on keeping the guide in step names `/review-docs` and `--all`.
- `aia-narrative-writer` keeps its callers in the plugin, `/aia:start` among them (ADR-67).
