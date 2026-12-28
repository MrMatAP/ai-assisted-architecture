# User guide

This guide is for everyone who takes part in designing a system's architecture with the AI-Assisted Architecture
methodology: architects, engineers, experts such as those for compliance, security or operations, and the people who will run
the system. It describes release <!-- aia:version -->0.0.0-dev<!-- /aia:version --> of the methodology. After reading it you know how an architecture is designed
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
or you can work with an agent and the `/aia:*` skills, or both, per topic.

## How this guide is organised

| **Page**                                    | **Read it to**                                                                |
|---------------------------------------------|-------------------------------------------------------------------------------|
| [Concepts](concepts.md)                     | Understand everything the role pages assume: read it before any role page     |
| [Lead architect](lead-architect.md)         | Set up an instance, steer the work and declare hand-offs                      |
| [Participant](participant.md)               | Contribute to a decision, through issues or through git and an agent          |
| [Expert](expert.md)                         | Be grilled on your discipline and review the decisions that touch it, operations included |
| [Engineer](engineer.md)                     | Receive an engineering spec and take part in later changes                    |
| [Reference](reference.md)                   | Look up skills, labels, branch names, files and findings                      |

## Which path to take

- **You open or comment on issues, or review pull requests:** read Concepts, then Participant.
- **You draft decisions with an agent:** read Concepts, then Participant.
- **You are responsible for the whole architecture, or set up a new instance:** read Concepts, then Lead architect,
  then Participant.
- **You are an expert for a discipline, operations included:** read Concepts, then Expert.
- **You will build a component:** read Concepts, then Engineer.
- **You are an Operations expert, or are named as the runtime contact of a component:** read Concepts, then Expert.

One person may hold several roles, and in a small instance, for example a proof of concept, one person may hold all of
them.

> **Note** the roles Engineer and Expert are named *engineering owner* and *discipline expert* in some of the
> methodology's older decision records; read them through [ADR-59](../adr/0059-role-terms-engineer-expert-operations.md).
> Operations is an expert, and the people who run a component are its runtime contacts.

> **Note** the methodology is built but not yet released, so the installation steps on the
> [Lead architect](lead-architect.md) page do not work yet.

Next: [Concepts](concepts.md).
