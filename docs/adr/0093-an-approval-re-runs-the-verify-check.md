---
id: ADR-93
date: 2027-01-01
issue: 93
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# An approval or a withdrawal re-runs the verify check

The instance's `aia-pr` check runs when a pull request is opened or pushed to, so an approval (ADR-74) left AIA-W005
and AIA-W008 stale until someone pushed or re-ran the check by hand. Re-running needs the "Actions: write" permission,
which a restricted token may lack. This amends ADR-7 (when the check runs), ADR-8 (the workflows of an instance) and
ADR-74 (when an approval is counted) by prose, and does not supersede them (ADR-4).

## Decisions

1. **New triggers.** The instance's `aia-pr` stub also runs on `pull_request_review` (`submitted`, `edited`,
   `dismissed`) and on `issue_comment` (`created`, `edited`, `deleted`). A comment starts a run only on a pull request,
   and only when its first line starts with `**Approved**` or `**Withdrawn**`, case-insensitively, as ADR-74 reads them.
   For a deleted comment that is the deleted text. Any other comment starts no run; comments posted by the workflow's
   own token start none anyway.
2. **The reusable workflow serves these events.** When the event carries no pull request, it takes the number from the
   issue, checks out the pull request's merge ref, and reads the current head commit, base and head branch. It posts
   the `aia-verify` status to the current head commit.
3. **Approval runs skip AI advice.** A run started by a review or a comment never runs AI advice, whatever
   `verify.ai_advice_in_ci` says, and the stub passes it no API key. It rewrites the findings and the information lines
   of the `<!-- aia-verify -->` comment and keeps the AI advice of the last full run unchanged.
4. **Their own concurrency group.** Approval runs are grouped per pull request apart from the runs a change starts.
   They cancel only earlier approval runs. The group is set on the job, so a comment that the filter skips joins no
   group and cancels nothing.
5. **Existing instances** get the triggers from `/aia:bootstrap upgrade`, which rewrites every stub.
6. **The manual re-run stays**, as a fallback for the lead architect when an approval run does not start. It needs a
   token with "Actions: write"; the bootstrap checklist says so.
7. **Forks.** Approval and comment runs use the base repository's token. `/aia:bootstrap` reports whether the repository
   allows forking, as information, and changes nothing. The user guide recommends a private repository in an
   organisation with forking turned off, because GitHub allows turning forking off only for private or internal
   repositories of an organisation.
8. **The minimal setup is supported.** The approval re-run needs neither AI in CI nor `review.enforce`. An instance
   with neither is fully supported.

## Considered Options

- **Re-run by hand, documented**: the test drive showed it is missed on almost every pull request, and a restricted
  token cannot do it.
- **A scheduled re-run**: approvals would still lag, and most runs would find nothing new.
- **AI advice on approval runs**: an approval changes no content, so the advice would only repeat, at a cost.
- **Every comment re-runs the check**: most comments are discussion, and each run would cost minutes for nothing.

## Consequences

- `packages/aia/templates/workflows/aia-pr.yml` and `.github/workflows/aia-pr.yml` change, and `test/workflows.test.mjs`
  covers the stub's triggers and filter.
- The specifications of `/aia:bootstrap`, `/aia:merge` and `/aia:verify` change.
- What the report says about whose approvals counted is #109.
