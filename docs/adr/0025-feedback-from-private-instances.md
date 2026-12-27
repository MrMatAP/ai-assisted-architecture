---
id: ADR-25
date: 2026-12-27
issue: 25
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# Methodology issues from an instance are drafted, leak-checked and confirmed before they are filed

Instances are often private, while the methodology is public, and questions about the methodology arise while using it.
The participants who meet them should not have to remember what may be disclosed. `/aia:feedback` therefore drafts a
methodology issue in generic terms, checks the draft against the instance's own names, and files it only after the
participant confirms. Links point from the instance to the public issue, never the other way.

## What a methodology issue may contain

- **May:** the part of the methodology concerned (a skill, an ADR, a finding code, a workflow, the config), the
  situation in general terms, an invented example, and the proposed change.
- **Must not:** names or ids of the instance's systems, components, flows, actors or external systems; names of people
  or hosts; text from its issues, pull requests or ADRs; fragments of its model; its labels; the instance repository's
  name or URL.

## The leak check

`aia leak-check <draft>` compares the draft with the instance's element ids and names, its labels, the names on its
roster, its ADR titles and the repository's name. It lists every match with its source. The participant rewrites the
draft or approves each match explicitly; confirming the draft as a whole does not approve a match. Only then is the
issue filed. The check catches names, not recognisable descriptions: the participant's confirmation covers those.

## Links and records

- The public issue never names or links the instance.
- When an instance issue gave rise to it, that issue gets a comment "Methodology issue: <url>", listing any matches the
  participant approved.
- A decision that works around the question lists the methodology issue among its follow-ups.

## Where and as whom

- `feedback.repository` in `aia.json` names where methodology issues go: the methodology repository by default, or an
  organisation's own fork or tracker. With `none`, `/aia:feedback` files nothing and writes the draft to `build/`.
- The issue is filed under the participant's own login, which shows publicly that they work on some instance.
  `/aia:feedback` says so and offers to hand the draft to the lead architect to file instead.

## Considered Options

- **Rules in the README only**: every participant would have to know them by heart.
- **A leak check that blocks**: false positives, such as common words used as element names, would make filing
  impossible; an explicit approval per match keeps the participant responsible.
- **Linking the public issue to the instance**: discloses the instance and breaks for readers without access.
