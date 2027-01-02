---
name: start
description: Start the decision for a resolved issue of an AI-Assisted Architecture instance. Creates the aia/<issue>-<slug> branch from the latest main, drafts the ADR from the resolution comment, and proposes the changes to the model, specs, narrative and views. Use for "start issue N" or "draft the decision".
---

# /aia:start

Specified in `docs/skills/start.md` of the methodology (ADR-4, ADR-11, ADR-14). Read
`<skill>/references/RULES.md` first, where `<skill>` is the folder of this file. `aia` means the launcher
`node "<skill>/scripts/aia.mjs"`.

## 1. Check the issue

0. `git fetch --prune origin`. **Stop** and offer to fix it, never changing the checkout without confirmation (#146),
   when the checkout is behind `origin/main` or is neither `main` nor a branch of the ticket in hand: offer
   `git switch main` and `git pull --ff-only`, or `/aia:catchup` on the ticket's own branch. The model, the ADRs and
   the pinned tooling are read from the checkout, so a stale one grills and drafts against an old architecture.
1. `gh issue view <n> --json number,title,author,assignees,comments,state`. The issue needs a comment that starts with
   `## Resolution`; write the latest one to `build/start/<n>-resolution.md` and run `aia resolution` on it. **Refuse**
   when there is none or it reports problems; point to `/aia:discover`.
2. **Refuse** when a pull request already links the issue:
   `gh pr list --state all --search "<n> in:body" --json number,body` with `Closes #<n>` or `Refs #<n>` in its body.
3. **Warn**, without refusing, about approvers and experts concerned (ADR-9) who have not confirmed the resolution with
   a 👍 or a reply. Skip this when `review.approvals` in `aia.json` is `ignore` (ADR-120).
4. **Objections** (ADR-119): `aia objections --issue <n> --format json > build/start/<n>-objections.json`. For each
   person it lists as having given a 👎 without a reason, ask them on the issue for an `**Objection**` reply. For the
   **unsettled** objections, by `mode`:
   - `enforced`: **refuse**. Name each objection and say to have the lead architect settle it (a **Dissent** entry in a
     revised resolution) or to revise the resolution.
   - `notification`: **stop** before drafting, show each objection with its author and reason, and go on only when the
     participant confirms. `/aia:merge` then lists them in the pull request.
   - `ignore`: list them once and go on.
   Objections from people not concerned are shown as information.
5. If a local branch `aia/<n>-*` or `aia/<n>.*` exists, **stop** and offer to switch to it.

## 2. Clean up and branch

1. `git fetch --prune origin`. For each local `aia/*` branch whose upstream is gone: ask GitHub whether its pull
   request merged (`gh pr list --state merged --head <branch>`); delete it with `git branch -D` only then. A branch with
   unpushed commits is reported, never deleted.
2. Ask whether the issue is split into several ADRs; if so, which part this is (`<n>.<part>`).
3. `git switch -c aia/<n>-<slug> origin/main` (or `aia/<n>.<part>-<slug>`), with the slug from the issue title.

## 3. Draft, part by part

Draft each part, show it, and write it only when the participant accepts or changes it. Use numbered rounds.

1. **The ADR.** Propose a title that states the decision ("Loans end after four weeks", not "Loan period"), then
   `aia adr-draft --issue <n> [--part <p>] --title "<title>" --resolution build/start/<n>-resolution.md --author <issue author> --claimed-by <assignee> --context "<one to three sentences>"`.
   Tighten its prose to the ADR-4 template: title, context, decision and why, optional Considered Options and
   Consequences. Add `supersedes` when it replaces an ADR.
2. **The model.** For every id under **Elements**: add, change or remove the fragments under `drafted/model/` (one file
   per node, relationship or flow, named after its unique id, ADR-5). Turn proposed labels into kebab-case ids.
   For a relationship that crosses a component's boundary, follow what **Decision** settled about its contract
   (ADR-165); where it is silent, propose the protocol and the format and ask the participant to confirm:
   - **An external end** (a node with `metadata.external`, or a system in no component), in either direction: when
     the external system publishes the contract, set `metadata.realization` to its `https://` URL and draft nothing.
     Draft a proposal under `drafted/contracts/<external-id>/` only when none is published, or when the instance
     defines the contract itself.
   - **Otherwise**, draft the **Contract Proposal** (ADR-161): an OpenAPI skeleton for requests and responses, an
     AsyncAPI skeleton for events, or `.md` prose when the contract has no machine-readable form, with the operations,
     messages or terms the decision supplies, at `drafted/contracts/<provider-id>/<name>.openapi.yaml`,
     `.asyncapi.yaml` or `.md`. The provider is the component that offers the contract.

   Reuse an existing proposal when the relationship shares a contract. Set `metadata.specification` to its path, and
   keep the major version inside the document, not in the file name. A proposal is what the architecture hands to the
   engineer, who may depart from it when realizing it, with no challenge and no change to the proposal; only a change of
   protocol, of the contract's owner or of the relationship is challenged (ADR-76). Hand-off requires the protocol (ADR-98); leave the protocol or
   the contract out only when the participant says it is not settled yet, and say that verify will warn (AIA-W010).
   Between the instance's own components, never set `metadata.realization`: engineering adds it once the contract is
   published. `aia assemble --check` must pass.
3. **Specs** (ADR-6). A new component or flow gets `drafted/specs/<kind>/<id>.md` with the front-matter of ADR-6. The
   resolution's **User stories** go in with `*From:* #<n>`. Requirements name this ADR in `*From:*`, and component
   requirements name the flow requirements they satisfy.
4. **Narrative and views** (ADR-13, ADR-67). Have the `aia-narrative-writer` agent draft the Arc42 narratives in
   `src/architecture/` that the decision affects. Its brief is the resolution, the ADR as drafted, the model changes, the
   narrative files the decision touches, the narrative-led sections that are still empty (§1, §2, §4, §8, §10 and §11:
   draft one only when the decision supplies its content, ADR-106), and the paths of `<skill>/references/NARRATIVE-STYLE.md` and
   `<skill>/references/RULES.md`, which every brief to a narrative agent names (ADR-100). Have `aia-narrative-reviewer` review the draft; the writer fixes the critical
   findings, and the rest are shown with the draft in one round per file (accept, edit or skip). Adjust the views in
   `drafted/views/` yourself. Glossary terms from the decision (`Term *X*: …`) go into `GLOSSARY.md`.
5. `aia verify --base origin/main --branch <branch>`. Fix or explain every introduced error before going on.

## 4. Leave behind

Commit what was accepted (`git add` by name; message `ADR-<n>: <title>`). Do not push. Next: `/aia:preview` to see the
documentation, `/aia:catchup` to bring in `main`, `/aia:merge` to raise the pull request.
