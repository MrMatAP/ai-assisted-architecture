# Test-drive scenario: Library lending

The system the personas design is the tooling's own test fixture, `packages/aia/test/fixtures/library`: a city library's
lending system. They reach it through the workflow, not by copying it; the fixture is the destination, and the
personas may invent details on the way, as long as they stay plausible for a library.

**The system:** patrons and librarians use a portal; the catalogue (catalogue API and database), membership (members API
and database) and lending (loans service and database) are components; payments handles fees; a notifier sends
reminders; patrons sign in through the city's identity provider. The flow *borrow a book* runs through portal,
lending, membership and catalogue. Only members may borrow (the fixture's ADR-3). The discipline is privacy (patron
data); operations runs the components.

Each phase names who acts, what they aim for, and what must hold afterwards. The orchestrator checks every
expectation on GitHub before the next phase, and logs the phase on #42.

## Round 1 (first release)

### 1. Bootstrap

- **Ada:** run `/aia:bootstrap` for "Library lending": she is the lead architect; discipline `privacy` maps to the
  maintainer's login, `operations` to nobody (Olu has no GitHub account); runtime defaults: Library operations, Head of
  operations, the operations hotline; approvals not enforced, lead self-approval on. Open the bootstrap pull request and
  merge it once the checks pass.
- **Maintainer:** apply the repository settings of `aia bootstrap checklist`.
- **Expect:** `aia.json` pinned to the release; `AGENTS.md` with the "Agent skills" section; `.claude/settings.json`
  with the marketplace at the release; the labels and issue forms; every skill ran its `<skill>/scripts/aia.mjs`.

### 2. Discovery

- **Ada:** open the first map, *lending in the city library*, with tickets for: who may borrow, how a loan is recorded,
  what the catalogue holds, what patron data is kept and for how long.
- **Ravi:** claim *who may borrow* and grill it with his agent to a resolution.
- **Priya, Felix (for Olu):** grill *what patron data is kept* on the issue (`aia:on-issue`): Priya answers for privacy,
  Felix relays Olu's answers on retention of logs, stating who answered.
- **Ravi:** claim *what the catalogue holds*, then release it with `/aia:unclaim` (he is pulled onto another task).
- **Expect:** two resolution comments; `aia-notify` mentions on the `aia:on-issue` ticket; the unclaim comment; the
  released ticket unassigned.

### 3. Decisions

- **Ravi:** `/aia:start` on *who may borrow*: the narrative writer drafts the Arc42 narrative and the reviewer reviews
  it; then `/aia:verify` (expect `AIA-A002` advice), `/aia:catchup`, `/aia:merge`.
- **Priya:** review the pull request for privacy; approve with a pull request review when it holds.
- **Ravi:** also post a comment starting with `**Approved**` (he is on no roster).
- **Ada:** approve with a comment starting with `**Approved**`; merge.
- Repeat with the other resolved tickets until the fixture's elements and the flow *borrow a book* exist.
- **Expect:** the CI verify comment on each pull request; Ravi's comment approval listed as ignored information
  (ADR-74); the narrative follows the style.

### 4. Build and release

- **Expect:** after each merge, the build on `main` renders `docs/architecture/`, releases the architecture version and
  publishes or updates the engineering spec issues of handed-off elements.

### 5. Fix

- **Ravi:** a typo or a description in the model, with `/aia:fix`.
- **Expect:** a small pull request without an issue; verify passes.

### 6. Hand-off

- **Ada:** `/aia:handoff` for *lending* and *borrow a book*, naming Erin as engineer and Olu's team as runtime
  contacts.
- **Ravi:** edit the body of Erin's spec issue by hand.
- **Erin:** open a challenge of one spec with the challenge form (`Challenges: #<n>`).
- **Expect:** the spec issues assigned to Erin; the hand-edited body restored by the next build with a comment, and
  `AIA-W009` on a pull request touching the element while no challenge is open; `aia:challenged` on the spec issue once
  Erin's challenge is open.

### 7. Lead architect handover

- **Ada:** propose Ravi as lead architect in a pull request; then hand it back.
- **Expect:** `AIA-W008` until the outgoing or incoming lead architect approves.

### 8. Version bump and feedback

- **Ada:** `/aia:version-bump` to 1.1.
- **Ravi:** `/aia:feedback` about something that confused him; it files an issue in the methodology repository.
- **Expect:** the new architecture version; the feedback issue, leak-checked, which the orchestrator labels
  `test-drive`.

### 9. Upgrade and two instances (#41)

- **Ada:** upgrade to the next methodology release with `/aia:bootstrap`.
- **Orchestrator:** a second, local-only instance pinned to the previous release on the same machine; record what
  loads where on #41.
- **Expect:** the pins moved; a deleted agent pin stays deleted.

### 10. Close

- **Orchestrator:** summarise on #42: phases passed, breaks filed, gaps (no third login).

## Later rounds

Each later release upgrades the repository and plays a new round, for example: a second flow (*return a book* or *pay
a fee*), a new discipline (accessibility), a deferred finding, a split issue, a conflict after `/aia:catchup`.
