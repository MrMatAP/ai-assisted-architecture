---
id: ADR-85
date: 2026-12-28
issue: 85
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# The tooling ships as a tarball attached to each GitHub Release

The launcher and the reusable workflows ran the tooling from npm at the pinned version, but publishing to npm is optional
and not configured, so no release could be used in an instance. This amends by prose, and does not supersede (ADR-4),
ADR-23, which describes the release as stamping the version into "the npm package".

## Decisions

1. **A tarball on every release.** After stamping the version, the release build packs `@mrmatap/aia` with `npm pack`
   and attaches `mrmatap-aia-<version>.tgz` to the GitHub Release `v<version>`.
2. **The launcher runs it.** For the release pinned in `aia.json`, the launcher runs
   `npx --yes --package <tarball URL> aia …`, the tarball URL being that release's asset. `AIA_TOOLING_PATH` still runs
   a local checkout instead.
3. **The reusable workflows default to it.** Their `tooling` input defaults to the same URL; an instance may still pass
   another package spec.
4. **npm stays optional.** The build publishes to npm only when `NPM_PUBLISH` is set, as before. Nothing depends on it.

## Considered Options

- **Publishing to npm**: it is the conventional path, but it needs credentials outside the repository, and a public
  package cannot be withdrawn after 72 hours or republish a version.
- **Installing from the git repository**: the tooling is one workspace of a monorepository, which `npx` cannot run from
  a git reference.

## Consequences

- A release is usable as soon as its build attaches the tarball; there is no other registry to configure.
- The tooling's dependencies still come from the npm registry when `npx` installs the tarball.
- The user guide and README describe installation from the release; their wording follows in the maintainer's
  documentation pass.
