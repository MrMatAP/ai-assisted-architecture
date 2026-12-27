---
id: ADR-7
date: 2026-12-27
issue: 7
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# Verification blocks only on deterministic errors a pull request introduces

Consistency checks must be reproducible to block a merge, yet much of what matters, such as whether an ADR's prose
matches the model, needs judgement. `/aia:verify` therefore reports findings at three severities: deterministic
**errors**, which must be resolved or deferred; deterministic **warnings**, which never block; and AI **advice**, which
never blocks. It checks the whole architecture, the branch merged with the latest `main`, but only findings the pull
request introduces count as errors, so a methodology upgrade that adds a check never blocks every open pull request.
Deferrals live in a file the lead architect approves, so verification needs no network.

## Findings

Every finding has a stable code (`AIA-E…` error, `AIA-W…` warning, `AIA-A…` advice), documented by the methodology.
Code plus the ids it concerns form the finding's fingerprint.

| Check                                                                                                                                                      | Severity                             | Deferrable |
|------------------------------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------|------------|
| `calm validate` on the assembled model (schema, dangling references)                                                                                       | error                                | no         |
| Outputs under `docs/architecture/` edited on a branch other than `integration/*` (ADR-8, ADR-14)                                                           | error                                | no         |
| Every structural change has an ADR in the same pull request (ADR-3)                                                                                        | error                                | no         |
| Every internal node belongs to exactly one component (ADR-10)                                                                                              | error                                | no         |
| Label names unique and at most 50 characters (ADR-10)                                                                                                      | error                                | no         |
| Every id an ADR names exists, unless a later ADR removes it (ADR-3)                                                                                        | error                                | yes        |
| Fragment file named after its unique id, fixed key order and indent (ADR-5)                                                                                | error                                | yes        |
| Every component and flow has a spec source (ADR-6)                                                                                                         | error                                | yes        |
| Spec traces resolve: `From` to an existing ADR that concerns the element, `Satisfies` to an existing requirement, user stories to a resolved issue (ADR-6) | error                                | yes        |
| `version` in `aia.json` not lower than the latest tag's major.minor (ADR-23)                                                                               | error                                | yes        |
| Logins and disciplines in `aia.json` exist; discipline labels are on the roster (ADR-9)                                                                    | error                                | yes        |
| An unknown `aia:` directive in a narrative or spec source (ADR-13)                                                                                         | error                                | yes        |
| A view naming an element that does not exist (ADR-13)                                                                                                      | error                                | yes        |
| A flow requirement that no component requirement satisfies (ADR-6)                                                                                         | warning; error in readiness check    | yes        |
| Proposed labels on a decision's issue that no element named in its ADR matches (ADR-10)                                                                    | warning                              | n/a        |
| Proposed labels older than `labels.proposed_stale_days` (ADR-10)                                                                                           | warning                              | n/a        |
| Approvals missing from the approvers (ADR-9)                                                                                                               | warning; error with `review.enforce` | yes        |
| A deferral whose finding no longer occurs                                                                                                                  | warning                              | n/a        |
| A view that selects nothing; a missing or empty Arc42 narrative (ADR-13)                                                                                   | warning                              | n/a        |
| ADR content versus the model, narrative versus the model, a requirement versus its ADR                                                                     | advice                               | n/a        |

Pull requests touching handed-off elements also carry an information line naming each element's runtime owner (team,
head, hotline); it is not a finding.

## Deferrals

`docs/deferrals.yml` lists deferred findings by fingerprint, each with its follow-up issue and a reason. A change to
the file needs the lead architect's approval. Deferring an error turns it into a warning until the entry is removed.

```yaml
- finding: AIA-E021 checkout/R-3
  issue: 57
  reason: Latency budget to be agreed with the payments team.
```

## Scope and introduced findings

`/aia:verify` evaluates the branch merged with the latest `main`. A finding that also occurs on `main` is reported once
as a warning; only findings the pull request introduces are errors. The hand-off readiness check is a stricter run on
a hand-off pull request for the elements it hands off; its criteria are in ADR-12.

## Where it runs

- Locally, the `/aia:verify` skill (also run by `/aia:catchup` and `/aia:merge`) reports all three severities, the
  advice coming from the AI in the participant's session.
- In CI, the reusable workflow runs the deterministic checks. AI advice runs in CI only when
  `verify.ai_advice_in_ci` is on in `aia.json` (default off); it then needs an API key as a repository secret, which
  the instance provides outside the methodology. AI advice is reported in a section of its own and never blocks.
- Output: a single pull request comment updated on every run, check annotations on the files, a Markdown report
  locally, and `build/verify.json` always.

## Considered Options

- **Reading deferrals from open GitHub issues**: verification would depend on the network and on live data.
- **Errors for every finding in the architecture**: every methodology upgrade would block all open pull requests.
- **AI checks that block**: not reproducible.
- **AI advice never in CI**: participants who only comment on issues would never see it; kept as the default.
