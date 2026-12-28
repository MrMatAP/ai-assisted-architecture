---
id: ADR-61
date: 2026-12-28
issue: 61
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# A local skill and a test keep the user guide and the README in step

The user guide and the README describe the methodology, and must follow its ADRs, skill specifications, glossary and
tooling. Keeping them in step was manual, although ADR-58 says the methodology uses its narrative agents for its own
user guide, and ADR-67 and ADR-68 define how those agents are called. This amends that statement of ADR-58 by prose,
and does not supersede ADR-58 (ADR-4).

## Decisions

1. **A local skill.** `/update-docs`, in `.claude/skills/update-docs/SKILL.md`, is a skill of the methodology repository
   alone and is never shipped. It has no specification under `docs/skills/`, because it has no instance to specify it
   for. It is a local skill, outside the glossary's **Skill** (a step of the workflow, named `/aia:<skill>`). Its text
   names the product it runs in, as the packaging of the repository's own tooling in the sense of ADR-75 decision 2.
2. **Methodology-only skills and agents live under `.claude/`.** The plugin holds only what instances use. Agents that
   exist to test-drive the methodology, which do not exist yet, are kept in `.claude/agents/` and are not shipped either. The maintainer installs
   the plugin from the checkout to have `aia-narrative-writer` and `aia-narrative-reviewer`.
3. **Scope.** The whole user guide and the whole README, including its build, test and release section. The skill does
   not change ADRs, the glossary or the skill specifications.
4. **Process.** The skill builds a touch list from `git diff origin/main...HEAD` over `docs/adr`, `docs/skills`,
   `GLOSSARY.md`, `packages/aia` and `plugins/aia`: ADR numbers, skill names, glossary terms, config keys and finding
   codes and labels. It searches the guide and README for them and hands the matches to the writer as its brief. The reviewer
   reviews each draft and the writer fixes the critical findings (ADR-67). It runs `npm test`, then the maintainer
   confirms one page at a time and only accepted pages are committed. The maintainer runs it on the branch that carries
   the ADR or spec change, so the guide lands in the same pull request.
5. **A test that can fail the build.** `test/docs.test.mjs` runs in `npm test` and so in the `build` check. It checks
   that relative links and their anchors resolve, that no page links an ADR that another supersedes, that the
   introduction carries the version marker, that every specified skill and every default key of `aia.json` has a row in
   the Reference, and that the paths and scripts the README names exist. The test reads the defaults from `DEFAULTS`,
   which `bootstrap.mjs` now exports. It leaves the glossary's _Avoid_ words to the
   reviewer, because a string match would flag the glossary's own contrasts.
6. **No agent in CI.** The test is deterministic. Narrative review in CI stays an open gap (#79).

## Considered Options

- **A skill in the plugin**: instances would receive a tool for a repository they do not have.
- **Only the test**: it cannot draft or judge prose.
- **Only the skill**: nothing would stop a stale page from merging.
- **Checking _Avoid_ words by string match**: the glossary and the guide quote them to contrast terms.

## Consequences

- A pull request that adds or renames a skill or a default key of `aia.json`, or breaks a link target, fails the build
  until the guide follows. A change of behaviour is left to `/update-docs` and to review.
- The README says to install the plugin from the checkout.
- Agents of the methodology repository that are not in the plugin have a home: `.claude/agents/`.
