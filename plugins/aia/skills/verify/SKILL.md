---
name: verify
description: Check an AI-Assisted Architecture instance for consistency. Runs aia verify on the branch against the latest main, adds AI advice, and offers to fix each introduced error or to draft a deferral. Use for "verify", "check the architecture", "what is wrong", or before raising a pull request.
---

# /aia:verify

Specified in `docs/skills/verify.md` of the methodology (ADR-7). Read `<skill>/references/RULES.md` first, where `<skill>` is the folder of this file. `aia` means the launcher `node "<skill>/scripts/aia.mjs"`.

1. `aia launcher` prints the plugin, pinned and tooling versions; warn when they disagree.
2. `git fetch origin`, then `aia verify --base origin/main --out build`. Add `--readiness auto` on an
   `aia/handoff-*` branch, and `--github` when `gh auth status` succeeds. With `--github`, also add `--pr <n>` when
   `gh pr view --json number --jq .number` finds the branch's pull request, and `--not-last` on a part of a split
   issue other than the last (ADR-14). It writes `build/verify.json` and `build/verify.md`, and never refuses to run.
3. Report the line that says whether the GitHub checks ran, against which repository and pull request, or why not.
   Then report errors, warnings, advice and information. Mark each error as introduced or already on `main` (`onBase`), and as
   deferrable or not. Each code is explained in the methodology's `docs/findings.md`.
4. **AI advice**, unless the participant passed `--no-ai`: compare the change (`git diff origin/main...HEAD`) with
   the sources. Check the ADR content against the model, the Arc42 narratives against the model, and each requirement
   against the ADR it comes from. Report up to ten points as **AIA-A001** advice, naming the file. Advice never blocks.
   Then have `aia-narrative-reviewer` review the narrative files that `git diff origin/main...HEAD` changes, whoever
   wrote them (ADR-68), with `<skill>/references/NARRATIVE-STYLE.md` and `<skill>/references/RULES.md` in its brief
   (ADR-100), and report each finding as **AIA-A002** advice with its rating in full, critical first.
5. For each introduced error, offer to fix it, or for a deferrable one to draft an entry in `docs/deferrals.yml`:
   `- finding: <fingerprint>`, `issue: <follow-up issue>`, `reason: "…"`, the reason always a double-quoted string
   (an unquoted ` #` starts a YAML comment and cuts it short). An entry replaces the `[]` of a file with no deferrals.
   Offer to open the follow-up issue. Change
   a file only when the participant accepts.
