# Contributing

Thank you for helping to improve the AI-Assisted Architecture methodology. This page covers how to raise a question or
a problem, how a change is decided, how to build and test the repository, and what a pull request needs.

Everyone who takes part agrees to the [Code of Conduct](CODE_OF_CONDUCT.md).

## Raise a question, an idea or a problem

- **Ask a question or float an idea** in [Discussions](https://github.com/MrMatAP/ai-assisted-architecture/discussions):
  *Q&A* for how to use the methodology, a skill or the `aia` command, and *Ideas* for something not yet concrete
  enough to be a change. *Show and tell* is for how you applied the methodology.
- **Report a bug or propose a change** by
  [opening an issue](https://github.com/MrMatAP/ai-assisted-architecture/issues/new/choose). The *Bug report* form
  asks for the part, the methodology version (`methodology` in your instance's `aia.json`), the agent, and what
  happened and what you expected. The *Change proposal* form asks for the problem, the proposal and an invented
  example.
- **From an instance**, run `/aia:feedback`. It drafts the issue in general terms, checks it against your instance's
  names, and files it only once you have approved every match. Use it rather than copying text from your instance:
  this repository is public, and your architecture may not be.
- **Security problems** must not go in a public issue or discussion. Report them through
  [private vulnerability reporting](https://github.com/MrMatAP/ai-assisted-architecture/security/advisories/new), as
  the [security policy](SECURITY.md) describes.

New issues are labelled `needs-triage`. The maintainer triages them to `ready-for-agent` when the change is settled and
can be implemented, `ready-for-human` when it needs a person, `needs-info` when more detail is needed, or `wontfix`.

## How a change is decided

The methodology records its decisions as architecture decision records (ADRs) in [`docs/adr/`](docs/adr/), following
its own rules ([ADR-4](docs/adr/0004-adr-identity-and-lifecycle.md)):

- A change of behaviour starts as an issue. Once it is worked out, it becomes an ADR named after the issue:
  `docs/adr/<issue, four digits>-<slug>.md`, identified as `ADR-<issue>`.
- An ADR is never edited once merged. A new ADR either supersedes an older one (`supersedes:` in its front-matter) or
  amends it by prose, saying which ADRs it amends and how.
- A fix that changes no decision, such as a bug in the tooling, a typo or a broken link, needs no ADR. Its pull request
  names the issue, or describes the fix when there is none.

The skills are specified in [`docs/skills/`](docs/skills/) in agent-neutral terms, and
[`GLOSSARY.md`](GLOSSARY.md) holds the terms. A change to a skill updates its specification in the same pull request.

## Build and test

You need git and Node.js 22.18 or newer, in a range the `engines` field of
[`packages/aia/package.json`](packages/aia/package.json) accepts. CI builds with Node.js 26.15.1.

```sh
npm install
npm test
```

`npm test` runs every test: the repository checks in [`test/`](test/) and the tooling package's tests in
[`packages/aia/test/`](packages/aia/test/). Some changes need a generated file brought up to date and committed with
them; a test, or for the shrinkwrap the build, fails until it is:

| **After changing**                              | **Run**                  | **It updates**                          |
|-------------------------------------------------|--------------------------|-----------------------------------------|
| the launcher or the plugin under `plugins/aia/` | `npm run package-agents` | the packaging for each agent, ADR-77    |
| a finding code in `packages/aia/src/verify/`    | `npm run findings-doc`   | `docs/findings.md`                      |
| the renderer, or the test fixture               | `npm run example`        | the fixture's committed output          |
| a dependency of `packages/aia`                  | `npm run shrinkwrap`     | the tooling package's shrinkwrap        |

To try your changes in an instance, set `AIA_TOOLING_PATH` to the `packages/aia` folder of your checkout. The plugin's
launcher then runs it instead of the released package. To try the plugin itself, install it from your checkout as the
[README](README.md#build-and-test-the-methodology-repository) shows.

## Documentation

The maintainer writes the [user guide](docs/user-guide/) and the README. A pull request that changes behaviour may
propose changes to them, following the narrative style in
[`plugins/aia/NARRATIVE-STYLE.md`](plugins/aia/NARRATIVE-STYLE.md). Before a pull request that changes an ADR, a skill
specification, the glossary, the tooling or the guide, run `/review-docs` from this checkout
([ADR-112](docs/adr/0112-review-docs-reviews-the-guide-and-never-writes-it.md)). Prose in Markdown wraps at 120
characters.

## Pull requests

1. Branch from the latest `main`. Keep one issue, or one fix, per pull request.
2. Run `npm test`, and commit any generated files the table above names.
3. Open the pull request with a title that reads as the outcome, such as the ADR's title. The pull request template
   gives the body its three sections and a checklist:
   - **Summary**: what changes and why, naming the issue (`Closes #<n>` or `Refs #<n>`).
   - **Evidence**: the tests run and what else shows the change works.
   - **Merge Danger**: the *Door* (two-way, or one-way when instances cannot go back) and the *Blast Radius* (what it
     affects if it is wrong).
4. The `build` check must pass. `main` accepts squash merges only, so the pull request's title and body become the
   commit on `main`.

Content written with an AI assistant is welcome. Mark issue comments an assistant wrote, and review what it wrote
before you submit it: you are responsible for every line of your pull request.

## Releases

Every merge to `main` is released automatically, as described in the [README](README.md#release) and
[ADR-23](docs/adr/0023-instance-bootstrap-and-versioning.md). Releases and their tags are immutable. You never tag or
release by hand.

## License

By contributing, you agree that your contribution is licensed under the [MIT License](LICENSE) of this repository.
