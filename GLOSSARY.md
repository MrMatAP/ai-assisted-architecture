# AI-Assisted Architecture Methodology

The language of a methodology for designing the architecture of a large-scale system collaboratively, with AI
assistance.

## Language

### Sources and outputs

**Source**:
A file participants change through pull requests, from which the outputs are built.
_Avoid_: input, original

**Output**:
A file written only by the build, rendered from the sources without AI.
_Avoid_: artefact (when meaning only generated files), generated docs

**ADR**:
A source recording why one decision was made, as a terse narrative for agents to consume.
_Avoid_: decision document, design note

**Model**:
The CALM description of what the architecture is now, assembled from its fragments.
_Avoid_: architecture file, CALM document

**Model element**:
A node, relationship, flow or interface of the model, identified by its unique id.
_Avoid_: component (which is a label scope), CALM object

**Fragment**:
A source holding one model element.
_Avoid_: CALM file, partial

**Structural change**:
A change to the model that adds or removes a model element, or changes a relationship's type or protocol.
_Avoid_: significant change, breaking change

**Baseline ADR**:
The ADR that brings an existing system's architecture into the model, introducing all of its model elements at once.
_Avoid_: initial import, bootstrap ADR

**Discrepancy**:
A disagreement between sources that `aia-verify` reports, such as an ADR naming a model element that does not exist.
_Avoid_: error, inconsistency (when meaning one reported item)
