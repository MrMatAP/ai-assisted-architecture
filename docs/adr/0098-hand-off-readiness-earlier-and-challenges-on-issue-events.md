---
id: ADR-98
date: 2027-01-01
issue: 98
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# Boundary interfaces are checked when introduced, and `aia:challenged` follows issue events

The test drive's first hand-off was refused with 14 errors: boundary relationships without a protocol or a
specification reference (ADR-12, criterion 5). Nothing had asked for them earlier. `aia:challenged` was set only by the
next build (ADR-76), which on a quiet instance can be days after a challenge opens. A refused hand-off left its spec
edits uncommitted, and `aia:after-handoff` was documented only in verify's output. This amends ADR-12 and ADR-76,
decision 2, by prose, and does not supersede them (ADR-4).

## Decisions

1. **Boundary interfaces are checked when they are introduced.**
   - `/aia:verify` raises **AIA-W010** for each relationship at a component's boundary that the change introduces or
     changes and that lacks a protocol or a `metadata.specification` reference. Only the relationships the change
     touches are checked, so the warning does not repeat on every pull request.
   - AIA-W010 cannot be deferred, and it stays a warning with `review.enforce` on.
   - `/aia:start` asks for the protocol and the specification reference while it drafts a model change that adds or
     changes such a relationship.
   - At hand-off, criterion 5 stays the blocking AIA-E014.
2. **`aia:after-handoff` stays per ticket.** It exempts the ticket from criterion 3 for every element the ticket
   concerns. A ticket that may be settled during engineering for some of its elements but not for others is split.
3. **`aia:challenged` follows issue events.** The instance's `aia-notify` stub also runs on the issue events
   `unlabeled`, `opened`, `edited`, `closed` and `reopened`. For an `aia:challenge` issue, a job adds or removes
   `aia:challenged` on every engineering spec issue its `Challenges: #n` lines name, now or before an edit, so that the
   label is on a spec issue while an open challenge names it. The build's sync stays the reconciliation that corrects
   any drift. `/aia:bootstrap upgrade` rewrites the stub; no new workflow is added.
4. **A refused hand-off stays committed and unpushed.** When readiness fails, `/aia:handoff` commits the spec edits on
   `aia/handoff-<id>`, does not push, and tells the participant to fix the failing criteria and run it again. The second
   run resumes on the existing branch.
5. **Challenges open through the web issue form**, which fills in the `Challenges:` line. A command is #121.

## Considered Options

- **`aia:after-handoff` per element**, with a line naming the elements: more syntax, where splitting the ticket is
  enough.
- **Keeping the lag of `aia:challenged`** and saying so: a spec issue that does not show its open challenge misleads
  its readers until the next merge.
- **A workflow of its own for challenges**: one more stub to pin and upgrade, for the same kind of trigger.
- **Readiness criterion 5 as an error from the start**: it would block decisions whose interfaces are not settled yet,
  which is normal before hand-off.

## Consequences

- `aia challenged` is a new tooling command, used by `aia-notify`.
- The specifications of `/aia:verify`, `/aia:start` and `/aia:handoff` change, and `docs/findings.md` lists AIA-W010.
- GitLab support (#111) must cover the issue-event automation, `aia:challenged` included.
