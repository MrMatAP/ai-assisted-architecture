---
name: bootstrap
description: Set up an AI-Assisted Architecture instance in a clone of an existing repository, change its configuration, or upgrade it to a new methodology release. Use when the lead architect wants to start an instance, reconfigure aia.json (roles, disciplines, branding, review, auto-merge), or move to a newer methodology version.
---

# /aia:bootstrap

Specified in `docs/skills/bootstrap.md` of the methodology (ADR-23, ADR-24). Read `<skill>/references/RULES.md`
first, where `<skill>` is the folder of this file. Below, `aia` means the launcher:
`node "<skill>/scripts/aia.mjs"`.

## 1. Take stock

1. `git rev-parse --show-toplevel` and `gh repo view --json nameWithOwner,defaultBranchRef`: this must be a clone of an
   existing GitHub repository. Never create a repository or change its visibility, access or settings.
2. `aia bootstrap defaults` prints the current configuration (`exists`, the values, the pinned `sha`) and
   `foreignWorkflows`. If `foreignWorkflows` is not empty, **stop**: name the files and ask the participant to move
   them out of `.github/workflows/` or adopt them by hand; bootstrap only manages files marked
   `# managed by aia-bootstrap`.
3. The latest methodology release:
   `gh release list --repo MrMatAP/ai-assisted-architecture --exclude-drafts --exclude-pre-releases --limit 1 --json tagName`,
   and its commit: `gh api repos/MrMatAP/ai-assisted-architecture/commits/<tag> --jq .sha` (the full 40-character hash).
4. The collaborators, to check logins: `gh api repos/{owner}/{repo}/collaborators --paginate --jq '.[].login'`, and the
   current user: `gh api user --jq .login`.

If the instance exists (`exists: true`), first ask what to change: **configuration** (go to 2) or an **upgrade** of the
methodology (go to 4).

## 2. Interview

Ask in numbered rounds, each question with its recommendation (the current value on an existing instance):

1. The system's **name** and its **one-line description**. There is no default; insist on both.
2. The **methodology release**: the latest release from step 1.3.
3. The **lead architect**: the current user on a new instance, the configured one on an existing instance. Naming someone else is a handover (ADR-72): say so, write it on the bootstrap branch, and leave the approvals to the pull request.
4. The **disciplines** and their **experts**, such as security, privacy or compliance. Check each login against the
   collaborators. For a login that is not a collaborator, and on a configuration change too, offer a name-only
   roster entry `{ "name": "<name>" }`: an expert without GitHub takes part through a facilitator (ADR-9, ADR-11). Suggest `operations` as a discipline, recommending its experts be the Ops team or head: they are
   experts like any other (ADR-71).
5. The **runtime-contact defaults**: Ops team, Ops head and hotline, used when a spec leaves them empty.
6. `build.auto_merge` (on); `review.approvals` (ADR-120), one of `notification` (recommended: approvers are asked,
   and a missing approval is a warning), `enforced` (a missing approval is an error of the `aia-verify` check) or
   `ignore` (no approval is sought or checked). An existing `review.enforce` is rewritten as `review.approvals`
   (`true` as `enforced`, `false` as `notification`); say so. Then `review.lead_self_approval` (on) and `review.consulted_only` (none), both written only when changed, `labels.proposed_stale_days` (5), `verify.ai_advice_in_ci` (off;
   needs an `ANTHROPIC_API_KEY` repository secret that the instance provides itself).
7. `feedback.repository`: where methodology issues go, `MrMatAP/ai-assisted-architecture` by default, an
   organisation's own tracker, or `none`.
8. **Branding**: the neutral default, or the instance's colours, font files and logo. The brand folder is `brand` in
   `aia.json`, `src/brand` unless the lead architect names another folder inside the repository. Overrides go into
   its `brand.json` key by key (`colours`, `font`, `logo`, `canvas`, `labelColours`, `nodeTypes`); file paths are
   relative to the brand folder, and the logo and fonts are copied there.
9. For an existing system: open the **baseline issue**? (Recommended when there is a system to bring in.)
10. Open a **pull request** at the end? (Recommended: yes.)

Repeat the full set of answers back and wait for confirmation.

## 3. Write

1. Branch: on any branch other than `main`, stay there. On `main`: `aia/bootstrap` for a new instance,
   `aia/bootstrap-settings-<yyyymmdd>` for a configuration change (today's date, so an earlier branch never blocks it).
2. Write the answers to `build/bootstrap-answers.json` with the keys `name`, `description`, `version` (the
   architecture's major.minor; `0.1` for a new instance), `methodology` (x.y.z, without `v`), `sha`, `roles`
   (`lead_architect`, `disciplines`), `runtime_defaults`, `build`, `review`, `labels`, `verify`, `feedback`, and
   `brandOverrides`.
3. `aia bootstrap apply --answers build/bootstrap-answers.json --dry-run` first: it lists the files that would change,
   and for each issue form the dropdown options it adds or removes. Show that list and go on only when the participant
   accepts it, so no form changes silently. Then `aia bootstrap apply --answers build/bootstrap-answers.json`. It writes only its own files: `aia.json`, the model
   header and empty source folders, the Arc42 narratives with their prompts (only when missing), `GLOSSARY.md` (only
   when missing), `src/brand/brand.json`, the three workflow stubs pinned by commit hash, the issue form,
   `.claude/settings.json` (the marketplace at the release tag, the plugin enabled; on an existing instance only if
   present, since it may have deleted the pin, ADR-77), `build/` in `.gitignore`, and the
   "Agent skills" section with `.aia/agents/*.md`.
4. Labels: `aia bootstrap labels --apply --dry-run` lists the labels it would create or update; show the list, then
   `aia bootstrap labels --apply`. It creates the missing labels, updates colour and description where they differ,
   never deletes one, and changes nothing on a second run.
5. `aia verify --no-validate` must report no errors; warnings about empty narratives are expected.
6. Commit only the files bootstrap wrote (`git add` them by name), with the message
   `Bootstrap the instance with methodology v<methodology>` for a new instance, and
   `Reconfigure the instance: <what changed>` for a configuration change.
7. If asked: the baseline issue, `gh issue create --title "Baseline: bring in the existing architecture"`, whose body
   lists the kinds of sources worth linking (never copying): structured specs (CALM, Structurizr, OpenAPI, AsyncAPI,
   protobuf), service catalogs, infrastructure as code, documents and diagrams, runtime evidence. Then push the branch
   and, if asked, `gh pr create` with a body that lists what was set up.

## 4. Upgrade

1. The target release and its commit, as in step 1.3. Refuse a release older than `methodology` in `aia.json`.
2. Branch: on `main`, `git switch -c aia/upgrade-<x.y.z>`; on any other branch, stay there. Then
   `aia bootstrap upgrade --to <x.y.z> --sha <commit>`. It moves the three pins together:
   `methodology` in `aia.json`, the commit hash in every workflow stub, and the marketplace `ref` in
   `.claude/settings.json`. It also writes the challenge issue form (ADR-76). An instance still laid out under `docs/`
   is moved to `src/`, `drafted/` and `generated/` with `git mv` first (ADR-106); list the moves it prints in the pull
   request body. Then bring the labels in line as in step 3.4
   (safe to repeat), so the labels a release adds exist.
3. `aia verify --base origin/main`; findings a new methodology release adds on existing content are warnings, not
   errors (ADR-7). Summarise them.
4. Commit with the message `Upgrade to methodology v<x.y.z>`, push and open the pull request as in step 3.
5. Say that once it merges, every participant updates their agent's plugin to the new release and restarts their
   agent. Until they do, each skill's launcher warns that the plugin and the instance's pin differ, and prints the
   commands that bring them in line; this is expected, not an error.

## 5. Leave behind

- Print `aia bootstrap checklist`: the repository settings the instance needs, which bootstrap never changes. Ask the
  participant to mark any the plan does not support "by convention".
- Report whether the repository allows forking: `gh api repos/<owner>/<repo> --jq .allow_forking`. If it does, say
  that approval and comment runs of the `aia-pr` check use the repository's own token, and that GitHub lets forking be
  turned off only for private or internal repositories of an organisation (ADR-93). Change nothing.
- Tell every participant to install the plugin once per clone: open the repository in Claude Code and accept the `aia`
  marketplace and plugin that `.claude/settings.json` offers, or run `/plugin install aia@aia`.
