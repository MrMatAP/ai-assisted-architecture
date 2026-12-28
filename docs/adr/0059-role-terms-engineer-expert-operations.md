---
id: ADR-59
date: 2026-12-28
issue: 59
author: MrMatAP
claimed_by: MrMatAP
contributors: []
---

# Role terms: Engineer and Expert replace the owner and discipline expert terms, and Operations is not a role

ADR-9 names a discipline expert, an owner with an engineering and a runtime aspect, and ADR-6, ADR-7 and ADR-12 use
those terms. The engineering owner and the engineer who receives the engineering spec are the same person. "Runtime
owner" described a team that is better understood as an expert for the operations discipline (ADR-71), and the
umbrella "owner" added no role of its own. Accepted ADRs are immutable (ADR-4), so this ADR fixes the vocabulary and
the older ADRs are read through it. It amends the wording of ADR-6, ADR-7, ADR-9 and ADR-12, not their decisions.

## Decisions

1. **Engineer** replaces "engineering owner": the participant to whom a component's or flow's engineering spec is
   assigned, who builds and changes it, and who approves its changes after hand-off.
2. **Expert** replaces "discipline expert" (ADR-71).
3. **Operations is not a role.** It is an expert for `discipline::operations` (ADR-71). The Ops team, Ops head and
   hotline recorded at hand-off remain metadata of the component or flow, called its **runtime contacts**, and replace
   "runtime owner" in prose.
4. **"Owner" is retired as a role term.** It remains only as plain language, such as "a decision is owned by its
   approvers until hand-off".
5. **Keys and labels do not change.** `owners.engineering`, `owners.runtime`, `runtime_defaults`, `roles.disciplines`
   and the `discipline::` labels keep their names, so existing instances need no migration.
6. **Reading older ADRs.** In ADR-6, ADR-7, ADR-9 and ADR-12, read "engineering owner" as Engineer, "discipline
   expert" as Expert and "runtime owner" as the runtime contacts of a component or flow.
7. **The rest follows.** Skill specifications, skills, the glossary and the messages of `aia` use the new terms. The
   user guide follows through #62 to #65.

## Considered Options

- **Supersede ADR-6, ADR-7, ADR-9 and ADR-12**: it would withdraw decisions that stand, to change words.
- **Rename the keys as well**: a breaking change to every instance for a naming gain only.
- **Keep "owner" as an umbrella**: it names no person who can be asked, and invites a third meaning next to the
  Engineer and the runtime contacts.

## Consequences

- The glossary drops Owner, Engineering owner, Runtime owner and Operations as role entries, and gains Runtime
  contacts.
- Finding messages and skill texts that name an engineering owner or a runtime owner say Engineer or runtime contacts.
- A reader of ADR-9 sees the old terms and meets this ADR through the issue, the glossary and the user guide.
