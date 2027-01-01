---
name: feedback
description: Raise a question or proposal about the AI-Assisted Architecture methodology from an instance. Drafts the issue in generic terms with an invented example, leak-checks it against the instance's names, and files it only after each match is rewritten or approved. Use for "report to the methodology", "this skill is wrong" or "methodology feedback".
---

# /aia:feedback

Specified in `docs/skills/feedback.md` of the methodology (ADR-25). Read `<skill>/references/RULES.md` first, where `<skill>` is the folder of this file.
`aia` means the launcher `node "<skill>/scripts/aia.mjs"`. It changes no files in the repository.

Instances are often private; the methodology is public. **Nothing that names or describes this instance goes into the
methodology issue**: not its systems, components, flows, actors, external systems, people, hosts, labels, model
fragments, or text from its issues, pull requests or ADRs, and not the repository's name or URL.

1. Ask what the question is, and which instance issue it came from, if any.
2. Name the part of the methodology concerned: a skill, an ADR, a finding code, a workflow or a key of `aia.json`.
3. Draft the issue in generic terms: the part concerned, the situation in general terms, an **invented example** in
   place of the instance's own (a library, a bookshop), and the proposed change. Do not sign it, and tell the
   participant not to: the issue is filed under their login, which is the record. Show it, and wait for acceptance.
4. Write it to `build/feedback-<slug>.md` and run `aia leak-check build/feedback-<slug>.md`. For **each** match, ask:
   rewrite, or approve this one explicitly. Confirming the draft as a whole approves no match. Repeat until the check
   is clean or every remaining match is approved.
5. `feedback.repository` in `aia.json` names the target (`MrMatAP/ai-assisted-architecture` by default). With
   `none`, stop here: the draft stays in `build/`.
6. Search for duplicates: `gh issue list --repo <target> --search "<keywords>" --state all`. If one covers the
   question, offer to comment there instead.
7. Say that the issue is filed under the participant's own login, which shows publicly that they work on some
   instance. Offer to hand the draft to the lead architect to file instead.
8. In a step of its own, and only after step 4 ended clean or with every remaining match approved, for the draft as it
   is now (run step 4 again after any change): on confirmation of the final draft,
   `gh issue create --repo <target> --title … --body-file build/feedback-<slug>.md`. Never file in the same step as a
   leak check.
   The public issue never names or links the instance.
9. On the instance issue it came from, if any, comment `Methodology issue: <url>` and list the matches that were
   approved. A decision that works around the question lists the methodology issue among its follow-ups.
