---
name: merge
description: Raise or update the pull request of an aia/* branch of an AI-Assisted Architecture instance. Merges the latest main, verifies, refuses while an introduced error is neither resolved nor deferred, pushes, and writes the title and body so the squash commit reads as ADR-14 shows. Use for "open the pull request", "raise the PR" or "update the PR".
---

# /aia:merge

Specified in `docs/skills/merge.md` of the methodology (ADR-7, ADR-14). Read `<skill>/references/RULES.md` first, where `<skill>` is the folder of this file.
`aia` means the launcher `node "<skill>/scripts/aia.mjs"`.

1. **Refuse** on `main` and on `integration/*`, and when the branch has no commits ahead of `origin/main`.
2. Bring in `main` exactly as `/aia:catchup` does: by merge, with each conflict confirmed.
3. `aia verify --base origin/main --branch <branch> --readiness auto --out build`, with `--github` when
   `gh auth status` succeeds, `--pr <n>` when the pull request exists, and `--not-last` as in step 5, so that the
   body counts what the CI check counts. Report the line that says whether the GitHub checks ran. **Refuse** while any error remains:
   for each one, offer to fix it, or for a deferrable one to draft an entry in `docs/deferrals.yml` with its follow-up
   issue and a reason, quoted as in `/aia:verify` (the lead architect approves deferrals in review). Warnings and advice do not stop the merge.
4. Contributors' names and ids for the trailers: for each login in the ADR's `claimed_by` and `contributors`,
   `gh api users/<login> --jq '{id, name}'`; write `{ "<login>": { "id": …, "name": … } }` to `build/users.json`.
5. For a decision: `aia objections --issue <n> --format json > build/objections.json` (ADR-119). Then
   `aia pr-body --base origin/main --verify build/verify.json --users build/users.json`, with
   `--objections build/objections.json` for a decision, `--not-last` for every part but the last of a split issue and
   `--description` for a fix. It gives the title (`ADR-n: <title>`,
   `Fix: <description>`, `Hand off: <ids>` or `Version <x.y>`) and the body: `Closes #n` or `Refs #n`, the gist of the
   ADR, the elements, the deferrals added, and one `Co-authored-by` trailer per contributor with a login. The verify
   findings are not in the body: the `aia-verify` check and its comment keep them current (#151).
6. Before the pull request is first opened, show the title and body and wait for confirmation.
7. `git push -u origin <branch>`, then `gh pr create --base main --title … --body …`, or `gh pr edit <n> --title … --body …`
   when it exists. Never merge it: reviewers or auto-merge do. Print its link, and say that an approval or a
   withdrawal re-runs the `aia-verify` check by itself (ADR-93). If it does not, the lead architect re-runs it.
   For each approval `build/verify.json` wants from someone without a GitHub login (an AIA-W005 that says "through a
   facilitator"), tell the participant that a facilitator with write access posts it as a pull request comment
   whose first two lines are `**Approved**` and `**On behalf of:** <name> (<discipline>)`, followed by what the person
   checked (ADR-11, ADR-74). The `aia-ask` comment on the pull request says the same.
