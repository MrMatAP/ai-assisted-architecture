# User guide

This guide is for everyone who takes part in designing a system's architecture with the AI-Assisted Architecture
methodology: architects, engineers, experts such as those for compliance, security or operations. It describes release <!-- aia:version -->0.0.0-dev<!-- /aia:version --> of the methodology.

This page covers:

- the problem the methodology solves
- its approach: issues, ADRs, a model and a build, with an AI where people write
- how this guide is organised
- which pages to read for your role

## The problem

A large system is designed by several people, each with their own expertise and at different levels of experience.
Their decisions must add up to one consistent architecture. The result must be readable by decision-makers, precise
enough for engineers to implement, and traceable back to the reasons behind each choice.

## The approach

The methodology keeps one repository per system, called an *instance*, and treats the architecture like 
code:

- Every decision is worked out in a GitHub issue and recorded in a short document, an *ADR*, that explains why. We are 
  leveraging [Matt Pocock's excellent Wayfinder and Grilling Skills](https://github.com/mattpocock/skills) to do that.
- What the architecture *is* is described in a machine-readable *model*, kept as small files, one per element.
- The documentation, the diagrams and the engineering specs are *built* from those sources by deterministic tools, so
  they always match.
- An AI assists wherever people write: it helps you work out a question, drafts the ADR and the changes it implies, and
  checks consistency. People review and approve everything before it reaches `main` via a pull request that may be 
  configured to require formal approvals.
- This workflow results in an architecture that is eventually consistent within the `main` branch of the repository. 
  The architecture is the overall reference. Individual components and flows are generated for engineers to realize the 
  architecture.

You do not need to use git to take part. You can contribute entirely through GitHub issues and pull request reviews,
or you can work with an agent and the `/aia:*` skills, or both, per topic.

## How this guide is organised

The [index](index.md) lists the pages in reading order, below the workflow figure.

| **Page**                                | **Read it to**                                                                                   |
|-----------------------------------------|--------------------------------------------------------------------------------------------------|
| [Concepts](concepts.md)                 | Understand everything the other pages assume: read it before any other page                      |
| [All participants](all-participants.md) | Learn the steps every participant shares, through issues or through git and an agent; every role page builds on it |
| [Lead architect](lead-architect.md)     | Set up an instance, steer the work and declare hand-offs                                         |
| [Expert](expert.md)                     | Be grilled on your discipline and review the decisions that touch it, operations included        |
| [Engineer](engineer.md)                 | Receive an engineering spec and take part in later changes                                       |
| [Reference](reference.md)               | Look up skills, labels, branch names, files and findings                                         |

## Which path to take

- **You are responsible for the whole architecture:** read Concepts, then All participants, then Lead architect. If you
  are setting up a new instance, you may go straight from Concepts to
  [I want to set up an instance](lead-architect.md#i-want-to-set-up-an-instance) and read All participants afterwards.
- **You are an expert for a discipline such as compliance, security or operations:** read Concepts, then All
  participants, then Expert.
- **You open or comment on issues, review pull requests, or draft decisions with an agent, and hold no other role:**
  read Concepts, then All participants.
- **You will build a component or flow:** read Concepts, then All participants, then Engineer.

One person may hold several roles, and in a small instance, for example a proof of concept, one person may hold all of
them.

Next: [Concepts](concepts.md).
