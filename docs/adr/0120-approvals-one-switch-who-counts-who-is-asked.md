---
id: ADR-120
date: 2027-01-01
issue: 120
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# Approvals are managed by one switch, and only the people concerned count

Approvals were defined across ADR-9, ADR-11, ADR-12, ADR-71, ADR-72 and ADR-74, and the implementation left gaps:

- nobody was asked to review;
- anyone who could comment could approve in someone else's name;
- hand-offs, deferrals and version bumps were never checked;
- `review.enforce` offered only two levels, with no way to switch approvals off.

This restates the mechanism in one place. It amends those ADRs by prose and does not supersede them (ADR-4).

## Decisions

1. **One switch, `review.approvals`,** replaces `review.enforce`, with one of three values:
   - `notification`, the default: approvers are asked, and a missing approval is a warning.
   - `enforced`: a missing approval is an error of the `aia-verify` check. An approval also stops counting when a later
     commit changes the approved ADR, or a model fragment it names (narrative-only commits do not reset it). And
     `aia verify --github` adds a notice when the rules for `main` do not require `aia-verify`.
   - `ignore`: no approval is sought or checked.
     - The report has one information line: "No approvals were sought: `review.approvals` is `ignore`."
     - There are no approval findings (AIA-W008 included), no review requests, no approval comments and no approval
       lines.
     - Approval runs (ADR-93) stop once they have read `aia.json`.
     - `/aia:start` does not warn about unconfirmed approvers.

   `review.lead_self_approval` and `review.consulted_only` stay, and have no effect under `ignore`.
2. **Migration.** `/aia:bootstrap` rewrites `review.enforce`: `true` becomes `enforced` and `false` becomes
   `notification`. Until then, `aia verify` reads the old key and adds a deprecation notice. Setting both keys is
   AIA-E015.
3. **An on-behalf statement counts only for a roster entry without a login** (ADR-11), posted by a collaborator with
   write access to the repository.
   - A statement on behalf of anyone else neither approves nor withdraws.
   - It is listed as information, with its reason.
   - Nobody can stand in for the lead architect.
4. **Approvers are asked.** `aia-pr` requests reviews, on every run and safe to repeat, from each approver with a login
   who has not approved.
   - People who cannot be requested get a new comment that mentions only those newly concerned, since an edited
     comment notifies nobody.
   - Consulted-only experts are requested too, and are reported as consulted and not counted.
   - For a roster entry without a login, the comment asks the pull request's author to arrange a facilitator.
   - `aia-notify`'s mentions on `aia:on-issue` issues are Discovery, not approval. They stay under every value.
5. **The lead architect approves hand-offs, deferrals and version bumps (AIA-W011).** This covers a hand-off pull
   request (ADR-12), an added or changed entry in `docs/deferrals.yml` (ADR-7), and a `Version <x.y>` pull request
   (ADR-23).
   - AIA-W011 cannot be deferred. It is a warning under `notification` and an error under `enforced`.
   - For hand-offs and version bumps, the lead architect's own approval always counts. For a deferral of their own
     error, `review.lead_self_approval` applies.
   - Opening a pull request does not count as approving it.
   - `Fix:` pull requests need no approval.
6. **Self-approval is recorded** as information (ADR-9): the claimant's own approval of their decision is listed and
   not counted.

## Considered Options

- **Keeping `review.enforce` and adding a second key** to switch approvals off: two keys whose combinations need
  explaining, where one value says it.
- **Counting on-behalf statements for anyone on the roster:** anyone could then approve for a member with a login, or
  for the lead architect.
- **A `facilitator` field per roster entry:** more configuration than checking write access, for the same protection.

## Consequences

- Decisions 1 to 3 take effect with this ADR.
- The rest is implemented in:
  - #135: asking;
  - #136: AIA-W011 and the self-approval line;
  - #137: the enforcement-only checks.
- Disagreements between approvers are #119.
