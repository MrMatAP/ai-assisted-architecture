---
name: catchup
description: Bring the latest main into an aia/* branch of an AI-Assisted Architecture instance by merge, never rebase, resolving each conflict only as the participant confirms. Use for "catch up with main", "merge main in", or after main moved on.
---

# /aia:catchup

Specified in `docs/skills/catchup.md` of the methodology (ADR-14, ADR-24). Read `<skill>/references/RULES.md`
first, where `<skill>` is the folder of this file. `aia` means the launcher `node "<skill>/scripts/aia.mjs"`.

1. **Refuse** on `main` and on `integration/*`. With uncommitted changes, ask to commit them first; stop otherwise.
2. Note the current commit (`git rev-parse HEAD`) so that giving up can be checked.
3. `git fetch origin && git merge --no-ff --no-edit origin/main`. Never rebase.
4. For each conflicted file (`git diff --name-only --diff-filter=U`), **one at a time**:
   - show both sides and what each branch meant (`git log --oneline -3 origin/main -- <file>`, and the same for the
     branch)
   - propose a resolution, and say why
   - ask: accept, change, or give up
   - never resolve automatically
   - never rewrite another participant's ADR: an ADR that `main` merged stays as merged; adapt this branch's ADR, or
     supersede the other in a new decision
   - for model fragments, keep both changes when they touch different keys, and check the result with
     `aia assemble --check`
5. **Give up** means `git merge --abort`; confirm that `git rev-parse HEAD` is the commit noted in step 2, and report
   that the branch is as it was.
6. When every conflict is resolved: `git add` the files, `git commit --no-edit`, then
   `aia verify --base origin/main --branch <branch>`. Report the discrepancies the merge introduced.
7. If the merge changed narrative files (`git diff --name-only <commit of step 2> HEAD -- src/architecture/`), have
   `aia-narrative-reviewer` review them, with `<skill>/references/NARRATIVE-STYLE.md` and
   `<skill>/references/RULES.md` in its brief (ADR-100). Report its findings as advice, critical first; they never
   block. Do not push.
