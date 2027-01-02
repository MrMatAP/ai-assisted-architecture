# Narrative style

The rules for narrative documentation: the Arc42 sections in `src/architecture/` and the user guide in `docs/user-guide/`.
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

1. **Synopsis first.** A page opens with a short synopsis: one paragraph of context that says what the subject is,
   why it exists and who the page is for, then a list of what the reader learns from the page ("This page covers:").
   Name any page that must be read first.
2. **Concepts once.** Explain a concept in full in one place, the concepts page for the user guide, and link to it from
   everywhere else. Do not re-explain it in depth later.
3. **Why before how.** Introduce a subject by the problem it solves and, where one exists, the simpler alternative and
   its limits, before the mechanics. Within that, simple before complex and concrete before abstract: an example or a
   scenario before the rule behind it.
4. **Task pages.** A page for a role opens with its subset of the workflow diagram, then answers "I want to…" in
   headings. Each task is a short numbered list of steps when order matters, otherwise prose. Name the skill or
   interface to use at each step.
5. **Say what happened.** After a step that runs a skill or command, state what it did and what it leaves behind: the
   branch, the file, the issue or the pull request. Show the expected output or outcome when it lets the reader check
   that the step worked.
6. **Section order**, where it fits: synopsis, core content, good practice, common pitfalls, related pages.
7. **Headings.** One `#` title, then `##` and `###`; never deeper than `####`. Similar pages use the same levels.
8. **Navigation.** Each page ends with links to the pages it leads to. Links are relative, and their text describes the
   target ("see [Phases](concepts.md#phases)"), never "here".

## Voice

The voice is that of a knowledgeable colleague writing a manual: calm, factual, precise and unhurried.

1. **Impersonal and direct.** Describe the methodology and its tools in the third person ("The build renders…",
   "`/aia:start` creates…"). Give instructions in the imperative ("Run `/aia:verify`."). Use "you" sparingly, where
   the reader's own situation matters ("If you hold no other role…"); never "we".
2. **Active voice, present tense.** Passive voice only where the actor does not matter.
3. **Short declarative sentences**, one idea each, in short paragraphs. Prose carries explanation; lists carry
   enumerations, options and steps.
4. **Plain and understated.** No marketing words, no exclamation marks, no humour. State what happens, not how good it
   is.
5. **Reasons with recommendations.** Every recommendation, default or restriction carries its reason in the same or the
   next sentence. "Never change the version inside a decision's pull request: concurrent decisions would clash over it."
6. **Candid about limits.** State plainly what is not supported, not yet done, optional or incomplete, and what a
   default is. Qualify ("typically", "in some cases") only where the qualification is true, never to hedge.
7. **Concrete examples.** Use specific, realistic names and values rather than placeholders where the point allows, and
   keep to one worked example across a page.
8. **Terms.** Introduce a term in italics in the sentence that defines it ("A *map* is an issue that…"), then use it
   unchanged. Define an acronym on first use on each page.
9. **Lists.** Parallel construction, `-` for unordered, numbers only for sequential steps. A bullet starts with a
   capital letter and has no final period unless it holds several sentences.
10. Consistent metaphors, or none.

## Callouts, tables and graphics

1. Callouts are blockquotes with a bold label and no emoji, one to three sentences each, used sparingly:
   - `> **Note**`: a prerequisite or a side fact the reader needs but that would interrupt the text
   - `> **Tip**`: a shortcut or a useful fact that the reader may skip
   - `> **Warning**`: an action that loses work, cannot be undone or breaks the instance; state the consequence, the
     reason and what to do instead
   - `> **Learn more**`: links to the ADRs or specifications behind the page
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
