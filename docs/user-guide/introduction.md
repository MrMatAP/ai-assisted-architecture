# User guide

This guide is for everyone who takes part in designing a system's architecture with the AI-Assisted Architecture
methodology: architects, engineers, discipline experts such as compliance or security, and the people who will run the
system. It describes release <!-- aia:version -->0.0.0-dev<!-- /aia:version --> of the methodology. After reading it you know how an architecture is designed
with this methodology, what your role is, and which steps you take.

## The problem

A large system is designed by several people, each with their own expertise and at different levels of experience.
Their decisions must add up to one consistent architecture. The result must be readable by decision-makers, precise
enough for engineers to implement, and traceable back to the reasons behind each choice.

## The approach

The methodology keeps one repository per system, called an *instance*, and treats the architecture like code:

- Every decision is worked out in a GitHub issue and recorded in a short document, an *ADR*, that explains why.
- What the architecture *is* is described in a machine-readable *model*, kept as small files, one per element.
- The documentation, the diagrams and the engineering specs are *built* from those sources by deterministic tools, so
  they always match.
- An AI assists wherever people write: it helps you work out a question, drafts the ADR and the changes it implies, and
  checks consistency. People review and approve everything before it reaches `main`.

You do not need to use git to take part. You can contribute entirely through GitHub issues and pull request reviews,
or you can work with Claude Code and the `/aia:*` skills, or both, per topic.

## How this guide is organised

| **Page**                                    | **Read it to**                                                                |
|---------------------------------------------|-------------------------------------------------------------------------------|
| [Concepts](concepts.md)                     | Understand everything the role pages assume: read it before any role page     |
| [Lead architect](lead-architect.md)         | Set up an instance, steer the work and declare hand-offs                      |
| [Participant](participant.md)               | Contribute to a decision, through issues or through git and Claude Code       |
| [Discipline expert](discipline-expert.md)   | Review the decisions that touch your discipline                               |
| [Engineer](engineer.md)                     | Receive an engineering spec and take part in later changes                    |
| [Operations](operations.md)                 | Know what is recorded about the teams that run a component, and what reaches you |
| [Reference](reference.md)                   | Look up skills, labels, branch names, files and findings                      |

## Which path to take

- **You open or comment on issues, or review pull requests:** read Concepts, then Participant.
- **You draft decisions with Claude Code:** read Concepts, then Participant.
- **You are responsible for the whole architecture, or set up a new instance:** read Concepts, then Lead architect,
  then Participant.
- **You are an expert for a discipline:** read Concepts, then Discipline expert.
- **You will build a component:** read Concepts, then Engineer.
- **You will run a component:** read Concepts, then Operations.

One person may hold several roles, and in a small instance, for example a proof of concept, one person may hold all of
them.

> **Note** the roles Engineer and Operations are named *engineering owner* and *runtime owner* in some of the
> methodology's older decision records and in its tooling. [Issue 59](https://github.com/MrMatAP/ai-assisted-architecture/issues/59)
> aligns them; this guide already uses the new names.

> **Note** the methodology is built but not yet released, so the installation steps on the
> [Lead architect](lead-architect.md) page do not work yet.

Next: [Concepts](concepts.md).
