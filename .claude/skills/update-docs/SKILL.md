---
name: update-docs
description: Bring the methodology's user guide (docs/user-guide/) and README up to date after a change to its ADRs, skill specifications, glossary, tooling or plugin. Only for the methodology repository; never shipped. Drafts with aia-narrative-writer, reviews with aia-narrative-reviewer and confirms one page at a time.
---

# /update-docs

Specified in ADR-61. Run it on the branch that carries the ADR or specification change, so the guide lands in the same
pull request. It needs the plugin installed from this checkout, which provides the agents `aia-narrative-writer` and
`aia-narrative-reviewer`. Read `plugins/aia/NARRATIVE-STYLE.md` and `plugins/aia/RULES.md` first.

## Changes

The files under `docs/user-guide/` and `README.md`, only after the maintainer accepts each page. It never changes ADRs,
`GLOSSARY.md`, `docs/skills/` or code, never pushes and never merges.

## Refuses or stops when

- The current branch is `main`.
- `git diff origin/main...HEAD` shows no change under `docs/adr`, `docs/skills`, `GLOSSARY.md`, `packages/aia` or
  `plugins/aia`. Say so and stop.
- The working tree has uncommitted changes in the guide or the README. Ask the maintainer to commit or stash them.

## 1. Build the touch list

1. `git fetch origin`, then `git diff origin/main...HEAD` over `docs/adr`, `docs/skills`, `GLOSSARY.md`,
   `packages/aia` and `plugins/aia`.
2. From the diff, collect the changed ADR numbers (and what each amends), skill names, glossary terms (including the
   _Avoid_ words they add), config keys, finding codes and labels.
3. Search `docs/user-guide/` and `README.md` for each. Report the matches by page and line, and the pages that no match
   reaches but that a change plausibly affects (for example a role change reaches every role page). Ask the maintainer
   to confirm the list, in numbered rounds, before drafting.

## 2. Draft and review

For each confirmed page:

1. Have `aia-narrative-writer` draft it. Its brief is the diff, the matches for that page, the current text and the
   instruction to change only what the sources require.
2. Have `aia-narrative-reviewer` review the draft. The writer fixes the critical findings. Keep the rest.
3. Write the draft into the working tree, not yet committed.

## 3. Check

Run `npm test`. Fix the failures that the drafts caused (a broken link or anchor, a missing Reference row, a README path)
and say which failures were already there. `test/docs.test.mjs` holds the deterministic checks of the guide and README.

## 4. Confirm

One page per round, in numbered rounds with your recommended answer: show the page's change and the remaining
reviewer findings, and ask to accept, edit or skip. Revert the pages the maintainer skips. Commit the accepted pages by
name, in one commit per concern, with a message that names the ADR or issue they follow. Do not push.
