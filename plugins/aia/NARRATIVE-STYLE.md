# Narrative style

The rules for narrative documentation: the Arc42 sections in `docs/arc42/` and the user guide in `docs/user-guide/`.
The `aia-narrative-writer` follows them when drafting, and the `aia-narrative-reviewer` checks any narrative against
them, whether an agent or a participant wrote it. The rules for every skill in `RULES.md` also apply.

## Grounding

1. **Self-contained.** A page reads complete without following a link. Explain what the reader needs in the page
   itself. An ADR or skill specification may be linked as a reference, in a `Learn more` callout, never as a
   prerequisite.
2. **Traceable.** Every claim about the methodology or the system traces to a current ADR, a skill specification, the
   glossary or a model element. Do not state what no source states; report the gap instead.
3. **Current only.** An ADR that another ADR lists under `supersedes` is not a source. Use and cite the ADR that
   supersedes it. A withdrawn ADR is not a source either.
4. **Glossary terms.** Use the terms of `GLOSSARY.md` exactly and never the words it lists under _Avoid_. When a
   needed term is missing, report it; do not invent one.
5. **No restating.** Summarise a source in a sentence and link it instead of copying it.

## Audience and structure

1. **Audience first.** The first lines of a page name who it is for and what the reader can do afterwards.
2. **Concepts once.** Explain a concept in full in one place, the concepts page for the user guide, and link to it from
   everywhere else. Do not re-explain it in depth later.
3. **Progressive disclosure.** Simple before complex, concrete before abstract: an example or a scenario before the
   rule behind it.
4. **Task pages.** A page for a role opens with its subset of the workflow diagram, then answers "I want to…" in
   headings, each a short numbered list of steps. Name the skill or interface to use at each step.
5. **Section order**, where it fits: introduction, core content, good practice, common pitfalls, related pages.
6. **Headings.** One `#` title, then `##` and `###`; never deeper than `####`. Similar pages use the same levels.
7. **Navigation.** Each page ends with links to the pages it leads to. Links are relative, and their text describes the
   target ("see [Phases](concepts.md#phases)"), never "here".

## Voice

1. Active voice, present tense, short paragraphs. Address the reader as "you" in instructions.
2. Plain language without marketing words. State what happens, not how good it is.
3. Define an acronym on first use on each page.
4. Lists: parallel construction, `-` for unordered, numbers only for sequential steps. A bullet starts with a capital
   letter and has no final period unless it holds several sentences.
5. Consistent metaphors, or none.

## Callouts, tables and graphics

1. Callouts are blockquotes with a bold label and no emoji: `> **Note**`, `> **Warning**`, `> **Learn more**`.
2. Tables: left-align text, centre symbols, right-align numbers; headers in bold and title case; cells short.
3. Code blocks carry a language tag. Show a command exactly as the reader types it.
4. Graphics are hand-written SVG next to the page, in the instance's branding. Never Mermaid or other text-diagram
   languages. Every graphic has alt text and is explained in the text around it.

## Review report

The reviewer reports advice, which never blocks a merge (ADR-7). Findings are numbered by severity:

- **C** (critical): wrong or untraceable claims, a superseded ADR used as a source, a page that cannot be understood
  without following a link, broken links
- **W** (warning): glossary terms misused, structure or voice inconsistencies, restated sources, missing navigation
- **S** (suggestion): better examples, clearer wording, content worth adding

Each finding gives, in this order: number and title, rule, file and line, the current text, the expected state and a
recommendation. Open the report with an overall assessment and the count per severity. Judge as a first-time reader
would: does the page flow, can they act on it, is anything assumed that no page explained?
