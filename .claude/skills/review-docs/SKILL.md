---
name: review-docs
description: Review the methodology's user guide (docs/user-guide/) and README against the narrative style and against the ADRs, skill specifications and glossary, after a change to them or on request. Reports findings in the session and never edits, commits or pushes. Only for the methodology repository; never shipped. Use --all to review everything, on any branch.
---

# /review-docs

Specified in ADR-112, which amends ADR-61. Needs the plugin installed from this checkout, which provides
`aia-narrative-reviewer`. Read `plugins/aia/NARRATIVE-STYLE.md` and `plugins/aia/RULES.md` first.

## Changes

Nothing. It never edits a file, commits, pushes, merges or posts. The maintainer makes every change.

## Arguments

- none: review the pages the current branch touches or reaches (the branch scope)
- `--all`: review every page under `docs/user-guide/` and `README.md`, on any branch, `main` included
- one or more paths under `docs/user-guide/` or `README.md`: review only those pages

## Refuses or stops when

In the branch scope only:

- The current branch is `main`. Say that `--all` or a path reviews it, and stop.
- `git diff origin/main...HEAD` changes nothing under `docs/adr`, `docs/skills`, `GLOSSARY.md`, `packages/aia`,
  `plugins/aia`, `docs/user-guide` or `README.md`. Say so and stop.

Uncommitted changes never stop it: it reviews the working tree as it stands.

## 1. Choose the pages

- **`--all` or paths:** the pages named, or all of them.
- **Branch scope:**
  1. `git fetch origin`, then `git diff origin/main...HEAD` over `docs/adr`, `docs/skills`, `GLOSSARY.md`,
     `packages/aia` and `plugins/aia`.
  2. From the diff, collect the changed ADR numbers (and what each amends or supersedes), skill names, glossary terms
     (with the _Avoid_ words they add), config keys, finding codes, labels and branch names.
  3. Search `docs/user-guide/` and `README.md` for each, and note the matches by page and line. Add the pages that no
     match reaches but that a change plausibly affects (a role change reaches every role page), and the pages the
     branch itself changes under `docs/user-guide/` and `README.md`.

Show the list of pages, with the reason each is on it, and go on without waiting.

## 2. Review each page

Run the two reviews for every page; the pages are independent, so review them in parallel where the agent allows.

- **Narrative.** Have `aia-narrative-reviewer` review the page. Its brief: the page path, the paths
  `plugins/aia/NARRATIVE-STYLE.md` and `plugins/aia/RULES.md`, and in the branch scope the touch-list matches for the
  page. Keep its findings as it reports them.
- **Semantic.** Check the page yourself against the sources. Take the current ADRs only: drop every ADR that another
  lists under `supersedes`, and withdrawn ones. Then read the skill specifications in `docs/skills/`, `GLOSSARY.md`
  and, for config keys, `DEFAULTS` in `packages/aia/src/bootstrap.mjs`. Report where the page:
  - describes behaviour that a current ADR or specification states differently, or that a later ADR changed
  - names a skill, config key, finding code, label, branch or path that does not exist or means something else
  - links an ADR that another supersedes
  - uses a glossary term against its entry, or an _Avoid_ word as a term (a quoted contrast is not a finding)

  Each semantic finding names the ADR, specification or glossary entry it clashes with. Do not judge whether a
  decision is right, only whether the page states it faithfully.

## 3. Check

Run `npm test`. Report each failure of `test/docs.test.mjs` as a critical finding on the page it names. Report other
failures in one line, as outside the review.

## 4. Report

In the session, nothing written to disk:

1. One paragraph: the scope, the pages reviewed and the count of findings per severity (C, W, S of
   `NARRATIVE-STYLE.md`).
2. Per page, in reading order (`index.md` first, then as its Contents lists, then `README.md`): the findings numbered
   by severity, each with its kind (narrative, semantic or test), file and line, the current text, the rule or the
   source it breaks, and a suggested fix. Say plainly when a page is clean.
3. Where the sources disagree with each other, say so in a closing list instead of choosing for the page.
