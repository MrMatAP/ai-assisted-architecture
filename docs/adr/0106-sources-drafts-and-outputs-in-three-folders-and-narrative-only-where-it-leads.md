---
id: ADR-106
date: 2027-01-02
issue: 106
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# An instance keeps what you write in `src/`, what the skills draft in `drafted/` and what the build writes in `generated/`; only narrative-led Arc42 sections need narrative

An instance kept everything under `docs/`, so nothing showed which files a person writes, which the skills draft and
which only the build may touch. Every Arc42 section with an empty narrative was a warning on every pull request,
including sections whose content the build generates. This amends ADR-5 (model fragments), ADR-8 (the build pipeline),
ADR-13 (Arc42, generated and narrative) and ADR-23 (bootstrap and versioning) by prose, and supersedes none of them
(ADR-4).

## Decisions

### Layout

1. **Three folders, by who writes them.**

   | Folder       | Who writes it                                                              | Holds                                                                                                    |
   |--------------|----------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------|
   | `src/`       | you; the narrative writer only proposes, and you confirm each file        | `src/architecture/NN-<slug>.md`, one per Arc42 section, and `assets/`; `src/brand/`; `src/deferrals.yml` |
   | `drafted/`   | the skills, from decisions; you may correct them                           | `drafted/adr/`, `drafted/model/` (nodes, relationships, flows, header), `drafted/specs/`, `drafted/views/` |
   | `generated/` | only the build                                                             | `index.md`, `architecture/`, `specs/`, `calm/architecture.json`, `diagrams/`                             |

2. `aia.json`, `GLOSSARY.md` and `AGENTS.md` stay at the root, where their conventions expect them. The agents'
   instructions that bootstrap manages move to `.aia/agents/`. `docs/` disappears from instances.
3. Verify treats `src/` and `drafted/` alike: anything in either may be edited, and every change is checked as before.
   Only `generated/` is protected, by AIA-E002. The `aia-pr` stub skips pull requests that change only `generated/**`
   (#101), and the user guide's warning about that follows.
4. **Migration.** `aia bootstrap upgrade` moves an instance laid out under `docs/` with `git mv`, so history follows.
   From this release the tooling reads only the new layout; an instance still under `docs/` gets AIA-E017 and nothing
   else. Verify reads a base before ADR-106 in the new layout, and a file only moved counts as unchanged, so the upgrade
   pull request reports no structural change.
5. The methodology repository is not an instance and keeps its own `docs/`.

### Narrative

6. **Only narrative-led sections need narrative**, per the Mode column of ADR-13: §1, §2, §4, §8, §10 and §11. A
   generated-led section (§3, §5, §6, §7, §9, §12) may carry narrative; with none, it renders its blocks alone, with no
   "Not yet written" marker and no AIA-W004.
7. **On a pull request**, narrative-led sections that are unwritten on `main` already are one information line.
   AIA-W004 stays a warning only for a narrative the pull request itself leaves empty or removes, and when verify runs
   without a base.
8. **Getting them written.** `/aia:start` also names the empty narrative-led sections in the narrative writer's brief,
   to be drafted only when the decision supplies their content. `/aia:discover` drafts §1 from the root map's
   **Destination** when it charts the root map, in a pull request of its own.
9. AIA-W004 stays non-deferrable.

## Considered Options

- **Two folders, `src/` and `generated/`:** would put hand-written narrative beside the ADRs and the model, which the
  skills draft, and hide the difference between owning a file and correcting a draft.
- **`intermediate/` for the drafts:** many toolchains use the name for throwaway build by-products that git ignores.
- **Both layouts for a transition period:** every path in the tooling would need two forms, and instances would drift.
- **Scoping AIA-W004 to the sections a pull request touches:** a decision rarely touches §1 or §4, so their gap would
  never be shown; the information line keeps it in view without noise.
- **Deferring AIA-W004:** after decision 7 it warns only about a gap the pull request creates, which is fixed, not
  deferred.

## Consequences

- The tooling, skills, workflows, templates, fixture and user guide use the new paths.
- The user guide's *Concepts* explains the three folders, the twelve Arc42 chapters with their modes and how narrative
  and generated blocks combine; *All participants* gains *I want to write narrative*.
