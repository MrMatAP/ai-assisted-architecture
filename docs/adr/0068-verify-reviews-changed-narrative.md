---
id: ADR-68
date: 2026-12-28
issue: 68
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# `/aia:verify` reviews changed narrative

`/aia:verify` reports AI advice that never blocks (ADR-7), but it does not check narrative against the shared narrative
style, which `aia-narrative-reviewer` applies (ADR-58). This amends ADR-7, ADR-24 and the `/aia:verify` specification
by prose, and does not supersede them (ADR-4).

## Decisions

1. **A review step.** `/aia:verify` runs `aia-narrative-reviewer` over the narrative files that
   `git diff origin/main...HEAD` shows as changed, whoever wrote them (ADR-58). `--no-ai` skips it, as it skips
   `AIA-A001`.
2. **One new advice code.** `AIA-A002` ("narrative review finding") keeps style findings apart from the content
   mismatches of `AIA-A001`. It is entered in `docs/findings.md`.
3. **Review rating.** The reviewer's C, W and S are the ratings **critical**, **warning** and **suggestion**. They are
   a scale of their own, distinct from **Severity**, and the text of `AIA-A002` prints the rating in full, critical
   first. The advice level stays single and none of them blocks.
4. **No fingerprint, no deferral.** Advice is reported by the participant's session and `aia verify` does not write it
   to `verify.json`, so `AIA-A002`, like `AIA-A001`, has no fingerprint and cannot be deferred.
5. **CI does not review narrative for now.** The CI run of `verify.ai_advice_in_ci` runs one prompt with read-only
   tools and the plugin is not loaded there. Reviewing narrative in CI needs configuration that cannot be tested yet,
   such as the model and its endpoint, and how the reviewer and the style reach the run. It is an open gap, tracked in
   #79. The user guide says so where it documents `verify.ai_advice_in_ci`, and tells a pull request reviewer to run
   `/aia:verify` on the branch when the pull request has no AI advice.

## Considered Options

- **Copying the style into the CI prompt**: it would repeat the style, which ADR-58 keeps in the plugin so that it is
  one.
- **Mapping the three ratings onto errors and warnings**: narrative style findings are judgements, and ADR-7 keeps
  judgements as advice.
- **Fingerprinting advice**: advice text changes between runs, so a fingerprint would not be stable.

## Consequences

- The plugin skill, the specification, `docs/findings.md` and the user guide describe the review and the CI gap.
- A pull request that touches narrative may carry `AIA-A002` advice from a participant's session and none from CI.
