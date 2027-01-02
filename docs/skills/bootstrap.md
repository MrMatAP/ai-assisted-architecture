# `/aia:bootstrap`

## Purpose and who uses it

Sets up an instance in a clone of an existing repository, changes its configuration later, and upgrades it to a new
methodology release. Used by the lead architect. See ADR-23 and ADR-24.

## Preconditions

- The `aia` plugin is installed for the user (README, Getting started).
- A clone of an existing GitHub repository. On `main` the skill creates `aia/bootstrap` for a new instance,
  `aia/bootstrap-settings-<yyyymmdd>` for a configuration change and `aia/upgrade-<x.y.z>` for an upgrade; on any
  other branch it commits there.
- `.github/workflows/` holds no workflow without the `# managed by aia-bootstrap` marker.

## Reads

`aia.json` if present (its values become the defaults), the repository's collaborators, the latest methodology release,
`.github/workflows/`, the existing labels.

## Writes

- `aia.json`: `version`, `methodology`, `brand` (the brand folder, `src/brand` unless set; an upgrade rewrites a folder it moves), `roles`, `runtime_defaults`, `build.auto_merge`, `review.approvals`
  (rewriting a deprecated `review.enforce`), `labels.proposed_stale_days`, `verify.ai_advice_in_ci`,
  `feedback.repository`.
- The `drafted/model/` header with empty `nodes/`, `relationships/` and `flows/`; `drafted/adr/`; `src/brand/`;
  `src/architecture/`, `drafted/specs/`, `drafted/views/`.
- The workflow stubs `aia-pr.yml`, `aia-main.yml`, `aia-notify.yml`, pinned by commit hash and marked.
- `.claude/settings.json`: the marketplace at `ref: v<methodology>` without auto-update, and the plugin enabled.
- Issue forms with discipline and element dropdowns (ADR-11).
- `.gitignore` entries for `build/`.
- The agent-skills configuration: an "Agent skills" section in `AGENTS.md` and `.aia/agents/*.md`. When the instance
  has a `CLAUDE.md`, it gets one line that points to `AGENTS.md`; an upgrade moves an older section from there
  (ADR-77). Only the Claude Code pin is written; the GitHub Copilot and Codex CLI pins follow once confirmed (#83, #82).
- On upgrade, an instance still laid out under `docs/` is moved to `src/`, `drafted/` and `generated/` with `git mv`,
  so history follows (ADR-106).
- Labels: triage, `wayfinder:*`, `aia:challenge` and `aia:challenged` (ADR-76), `discipline::<name>` for each discipline on the roster.
- The issue form for a challenge of an engineering spec (`aia-challenge.yml`).

## Asks

The system's name and one-line description (no default), the methodology release (latest), the lead architect (the
current user, or the configured one on an existing instance; a change is a handover, ADR-72), the disciplines and their experts (checked against collaborators; a name without a login is allowed; it suggests
`operations`, whose experts are experts like any other, ADR-71),
runtime-contact defaults, `build.auto_merge` (on), `review.approvals` (`notification`; or `enforced` or `ignore`, ADR-120), `review.lead_self_approval` (on) and `review.consulted_only` (none), both written only when changed, `feedback.repository` (the methodology
repository), branding (neutral or the instance's colours, font and logo), whether to open a baseline issue for an
existing system, whether to open a pull request.

On an existing instance it first asks what to change: configuration, or an upgrade of the methodology.

## Refuses or stops when

- A workflow without the marker exists.
- It would create a repository or change its visibility, access or settings.
- On an upgrade: the target release is older than the pinned one.

## Runs

`git`, `aia bootstrap labels --apply`, `gh issue create` (baseline), `gh pr create` when asked; `aia verify` on the result.

On an upgrade it moves three pins together, writes the challenge issue form and creates the labels of the release: `methodology` in `aia.json`, the commit hash in every workflow stub, and the
marketplace `ref` in `.claude/settings.json`. An agent pin the instance deleted stays deleted (ADR-77).

## Leaves behind

A commit on its branch or the current branch, optionally its pull request. Before it writes, it lists the files that
change, the issue-form options added or removed, and the labels created or updated. After an upgrade it tells the
participants to update their agent's plugin. Also a checklist of the repository
settings from ADR-14, each marked "by convention" where the plan does not support it, and, as information, whether
the repository allows forking (ADR-93). Finally it tells every participant
to install the plugin once per clone at project scope.
