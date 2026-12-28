# MrMat :: AI-Assisted Architecture Methodology

[![Release](https://img.shields.io/github/v/release/MrMatAP/ai-assisted-architecture?include_prereleases&label=release)](https://github.com/MrMatAP/ai-assisted-architecture/releases)

This repository documents a reusable **methodology for designing the architecture of a large-scale system
collaboratively**, with AI help. The methodology is public, its "instantiation" for a specific system is expected to be
private.

> **Status:** the methodology is built, but not yet released. The `aia` plugin, its tooling and the reusable workflows
> exist in this repository; the first release, the npm package and an end-to-end run on a test instance are still to
> come, so the installation steps in the user guide do not work yet.

## Using the methodology

Start with the **[user guide](docs/user-guide/introduction.md)**. It introduces the methodology and its concepts, and has
a section for each role: lead architect, participant, expert (operations included) and engineer.

The methodology's own decisions are in [`docs/adr/`](docs/adr/), the specification of every skill in
[`docs/skills/`](docs/skills/), and its vocabulary in the [glossary](GLOSSARY.md).

## What this repository provides

An instance of the methodology holds no tooling code: only its own sources, its outputs, a config file and thin workflow
files. This repository provides everything else required to apply the methodology, released together under one `vX.Y.Z` 
tag:

* **A tooling package** with the `aia` command line (`assemble`, `verify`, `render` and `sync`), depending on a pinned
  CALM CLI.
* **Reusable GitHub workflows** for pull requests (verification), for `main` (the build, release and sync) and for issue
  notifications, which the instance calls from short workflow files.
* **The plugin** holding the `/aia:*` skills and the narrative agents, which run the tooling at the pinned version.

The skills are specified in `docs/skills/` in agent-neutral terms; the plugin is the packaging of them for one agent
(ADR-75). Packaging them for another agent is tracked in [issue 77](https://github.com/MrMatAP/ai-assisted-architecture/issues/77).

## Repository layout

| Path                              | Holds                                                                              |
|-----------------------------------|------------------------------------------------------------------------------------|
| `docs/user-guide/`                | the user guide                                                                     |
| `docs/`                           | the methodology: ADRs and skill specifications                                     |
| `.claude-plugin/marketplace.json` | the marketplace, listing the one plugin `aia`                                      |
| `.claude/`                        | skills of this repository itself (and its own agents, if any), never shipped       |
| `plugins/aia/`                    | the plugin: its manifest, skills, agents and the launcher `scripts/aia.mjs`        |
| `plugins/aia/agent-definitions/`  | the narrative writer and reviewer, defined once for all three agents; `scripts/package-agents.mjs` generates the rest |
| `packages/aia/`                   | the tooling package `@mrmatap/aia` with the `aia` command line                     |
| `.github/workflows/build.yml`     | build, test, validate and release; versions as in [ADR-23](docs/adr/0023-instance-bootstrap-and-versioning.md) |
| `.github/workflows/aia-*.yml`     | the reusable workflows instances call: `aia-pr` (verify), `aia-main` (build, release, sync), `aia-notify` (mentions) |
| `packages/aia/templates/`         | what `aia bootstrap` writes into an instance: workflow stubs, issue form, agent docs |

## Build and test

```sh
npm install
npm test
```

runs every test, including a check that the plugin's generated packaging is in step (ADR-77). After changing the
launcher, a shared file at the plugin's root such as `RULES.md` or `NOTICE.md`, the manifest
`plugins/aia/.claude-plugin/plugin.json` or a narrative agent in `plugins/aia/agent-definitions/`, run `npm run package-agents`
and commit what it writes: each skill's `scripts/` and `references/`, `agents/`, `codex/agents/` and `.codex-plugin/`. To try the plugin against a local checkout of the tooling, set `AIA_TOOLING_PATH` to `packages/aia`;
the launcher then runs it instead of the released package.

To keep the user guide and this README in step with the methodology, make the plugin available from this checkout and run
`/update-docs` on the branch that changes an ADR or a skill specification (ADR-61). The marketplace is
`.claude-plugin/marketplace.json`, and a checkout installs from its path:

```sh
claude plugin marketplace add . --scope local
claude plugin install aia@aia --scope local
```

The skill drafts with the narrative writer, reviews with the narrative reviewer and asks you to confirm one page at a time. `test/docs.test.mjs` checks links,
anchors, superseded ADR links, the version marker, the Reference tables and the paths named here on every build.

## Release

The methodology itself is versioned like any of its instances, as described in
[ADR-23](docs/adr/0023-instance-bootstrap-and-versioning.md): the release build computes the version, writes it into the
npm package, the plugin manifest and the user guide's introduction, and creates the GitHub Release `vX.Y.Z`. To check or
stamp the version by hand:

```sh
node scripts/check-versions.mjs <version>
node scripts/stamp-version.mjs <version>
```
