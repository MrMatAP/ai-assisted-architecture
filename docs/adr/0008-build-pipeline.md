---
id: ADR-8
date: 2026-12-27
issue: 8
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# A pure renderer writes one output folder, and side effects on GitHub follow the merged outputs

Outputs must be reproducible and reviewable, yet the build also changes things on GitHub: labels and `eng-spec`
issues. The tooling therefore separates a pure renderer, which turns files into files, from a sync step, which applies
side effects only after the rendered outputs have merged into `main`. All outputs live in one folder that only the
build writes, as Markdown with SVG and PNG, browsable on GitHub without hosting. Previews are rendered locally only.
This amends ADR-5 (the assembled model moves into the output folder) and ADR-7 (the hand-edit check covers that
folder).

## Outputs

```
docs/architecture/index.md                       title page: architecture version, links
docs/architecture/arc42/NN-<slug>.md             the twelve Arc42 sections (ADR-13)
docs/architecture/specs/components/<id>.md       rendered engineering specs (ADR-6)
docs/architecture/specs/flows/<id>.md
docs/architecture/diagrams/<name>.svg, .png      headline diagrams, flow excerpts, views
docs/architecture/calm/architecture.json         the assembled model
```

Only the build, on `integration/*` branches, writes under `docs/architecture/`. A static website may be added later
as another renderer.

## The `aia` command line

| Command                  | Does                                                                                   | Network                                         |
|--------------------------|----------------------------------------------------------------------------------------|-------------------------------------------------|
| `aia assemble`           | builds the model from `docs/model/`                                                    | none                                            |
| `aia verify`             | produces the findings (ADR-7)                                                          | none, except AI advice and pull request context |
| `aia render --out <dir>` | produces every output from the sources; pure and deterministic                         | none                                            |
| `aia leak-check <draft>` | lists the instance's names found in a methodology issue draft (ADR-25)                 | none                                            |
| `aia sync`               | labels (ADR-10), `eng-spec` issues (ADR-6, ADR-12), closing issues of removed elements | GitHub                                          |

`/aia:preview` runs `aia render --out build/preview` on the participant's machine.

## Previews

Previews are local only. Participants who contribute only through issues get a preview from a facilitator with
access; CI renders no previews.

## Workflows

All three are reusable workflows of the methodology, called by stubs that `/aia:bootstrap` installs, pinned by commit
hash and marked `# managed by aia-bootstrap`.

- `aia-pr.yml`, on pull requests: runs `aia verify` and reports the `aia-verify` check (ADR-7).
- `aia-main.yml`, on every push to `main`, one run at a time, never cancelled:
  - after a decision or fix: renders into a new `integration/<timestamp>` branch, numbers it with the workflow's
    run number as micro (ADR-23), opens a pull request titled `Build vX.Y.Z` (auto-merge when `build.auto_merge` is
    on), reports the `aia-verify` status on it itself, and closes older open build pull requests as superseded;
  - after a build pull request: creates the GitHub Release `vX.Y.Z` (ADR-23) and runs `aia sync`, so labels and
    issues always point at merged outputs.
- `aia-notify.yml`, on issue label events: mentions the people concerned (ADR-11).

The build reports the `aia-verify` status on its own pull requests because GitHub runs no workflows for pull requests
created with the default Actions token; no extra credentials are needed.

## Considered Options

- **A static website on GitHub Pages**: one site per repository, and a paid plan for private repositories.
- **Previews rendered by CI for every pull request**: complexity for few participants; facilitators provide them.
- **Sync as part of the build pull request**: issues would point at outputs not yet merged.
- **A GitHub App or personal token for the build**: credentials for every instance to manage.
