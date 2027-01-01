# MrMat :: AI-Assisted Architecture Methodology

[![Release](https://img.shields.io/github/v/release/MrMatAP/ai-assisted-architecture?include_prereleases&label=release)](https://github.com/MrMatAP/ai-assisted-architecture/releases)

This repository documents a reusable **methodology for designing the architecture of a large-scale system
collaboratively**, with AI assistance particularly by the [Matt Pocock Skills](https://github.com/mattpocock/skills).
The methodology is public, its "instantiation" for a specific system is expected to be private.

## Using the methodology

Start with the **[user guide](docs/user-guide/index.md)**. It introduces the methodology and its concepts, and
has a section for each role: lead architect, expert (operations included) and engineer.

The methodology's own decisions are in [`docs/adr/`](docs/adr/), the specification of every skill in
[`docs/skills/`](docs/skills/), and its vocabulary in the [glossary](GLOSSARY.md).

## What this repository provides

An instance of the methodology holds no tooling code: only its own sources, its outputs, a config file and thin workflow
files. This repository provides everything else required to apply the methodology, released together under one `vX.Y.Z`
tag:

- **A tooling package** with the `aia` command line (`assemble`, `verify`, `render` and `sync`), depending on a pinned
  CALM CLI.
- **Reusable GitHub workflows** for verification in pull requests, for building, releasing and synchronizing with
  the `main` branch and for issue notifications.
- **The agent plugin** holding the `/aia:*` skills and the narrative agents, which run the tooling at the pinned
  version.

The skills are specified in `docs/skills/` in agent-neutral terms; the plugin packages them for Claude Code, GitHub
Copilot and Codex CLI (ADR-75, [ADR-77](docs/adr/0077-one-plugin-for-three-agents.md)). Testing them in GitHub Copilot
and Codex CLI is tracked in [issue 83](https://github.com/MrMatAP/ai-assisted-architecture/issues/83) and
[issue 82](https://github.com/MrMatAP/ai-assisted-architecture/issues/82).

## Repository layout

| Path                              | Holds                                                                            |
|-----------------------------------|----------------------------------------------------------------------------------|
| `docs/user-guide/`                | the user guide                                                                   |
| `docs/`                           | the methodology: ADRs and skill specifications                                   |
| `.claude-plugin/marketplace.json` | the marketplace, listing the one plugin `aia` for Claude                         |
| `.claude/`                        | skills and agents to maintain the methodology itself. Never shipped towards an instantiation of the methodology |
| `plugins/aia/`                    | the plugin: its manifest, skills, agents and the launcher `scripts/aia.mjs`      |
| `plugins/aia/agent-definitions/`  | the narrative writer and reviewer agents                                         |
| `packages/aia/`                   | the tooling package `@mrmatap/aia` with the `aia` command line                   |
| `.github/workflows/build.yml`     | version, build, test, validate and release of the methodology itself             |
| `.github/workflows/aia-*.yml`     | the reusable workflows instances call: `aia-pr` (verify), `aia-main` (build, release, sync), `aia-notify` (mentions) |
| `packages/aia/templates/`         | what `aia bootstrap` writes into an instance: workflow stubs, issue form, agent docs |

## Build and test the Methodology repository

```sh
npm install
npm test
```

Runs every test, including a check that the plugin's generated packaging is in step with
[ADR-77](docs/adr/0077-one-plugin-for-three-agents.md).

Run `npm run package-agents` after changes to the [launcher](plugins/aia/scripts/aia.mjs) or the
[plugin](plugins/aia/), and commit what it writes into their respective directories. To try the plugin against a local
checkout of the tooling, set `AIA_TOOLING_PATH` to `packages/aia`; the launcher then runs it instead of the released
package.

The maintainer writes the user guide and the README. Before opening the pull request for a branch that changes an ADR,
a skill specification, the glossary, the tooling or the guide, make the plugin available from this checkout and run
`/review-docs` (see [ADR-112](docs/adr/0112-review-docs-reviews-the-guide-and-never-writes-it.md), which amends
[ADR-61](docs/adr/0061-a-local-skill-and-a-test-keep-the-guide-in-step.md)).

```sh
# If you installed it before, remove the marketplace first (skip this on a first install)
claude plugin marketplace remove aia
claude plugin marketplace add . --scope local
claude plugin install aia@aia --scope local
```

The skill takes one of three forms:

- `/review-docs`: the branch scope, the pages that the branch's changes to ADRs, skill specifications, the glossary,
  the tooling or the plugin reach, plus the guide and README pages the branch itself changes. It stops on `main`, and
  when the branch changes none of these.
- `/review-docs --all`: every page of the guide and the README, on any branch, `main` included
- `/review-docs <path>…`: only the named pages, each under `docs/user-guide/` or `README.md`

In every form, the skill reviews uncommitted changes as they stand in the working tree.

The skill has the [narrative reviewer](plugins/aia/agent-definitions/aia-narrative-reviewer.md) review each page
against the narrative style, and itself checks each page against the ADRs, the skill specifications and the glossary.
It runs `npm test`, reports its findings in the session and changes no file. Independently of the skill, every build
runs `test/docs.test.mjs`, which checks links, anchors, superseded ADR links, the version marker, the Reference tables
and the paths named here; the skill reports its failures as findings.

## Release

The methodology itself uses versioning like any of the instances where it was applied. Versioning is described in
[ADR-23](docs/adr/0023-instance-bootstrap-and-versioning.md). CI performs release builds when merging the methodology
repository into the `main` branch via an approved Pull Request. This will

- Compute the version and write it into the tooling package, the plugin manifest and the user guide's introduction
- it then creates the GitHub Release `vX.Y.Z`, packs the tooling package and attaches it to that release as
  `mrmatap-aia-<version>.tgz`

The micro version is the run number of the build workflow, so it grows with every run, not by one per release. Major and
minor versions are bumped by hand, in the `major` and `minor` inputs of the "Version the methodology" step in
[`build.yml`](.github/workflows/build.yml).

## Acknowledgements

The methodology builds on [Matt Pocock's skills](https://github.com/mattpocock/skills), used under the MIT License:

- `/aia:discover` adapts the wayfinder, grilling and domain-modeling skills. The plugin carries their copyright and
  licence notice in [`plugins/aia/NOTICE.md`](plugins/aia/NOTICE.md).
- The methodology itself is maintained with the triage, grilling, domain-modeling and pr skills. They are not shipped
  with the plugin.
