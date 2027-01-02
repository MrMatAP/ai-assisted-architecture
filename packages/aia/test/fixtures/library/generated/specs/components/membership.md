# Membership

Component: members

[![Membership](../../diagrams/element-membership.svg)](../../diagrams/element-membership.png)

## User stories
- **US-1** As a librarian, I want to check a membership.
  - *From:* #3

## Requirements
- **R-1** A membership check answers within 300 ms.
  - *Success:* 99 % of checks within 300 ms.
  - *From:* ADR-3

## Notes

## Flows

- [Borrow a book](../flows/borrow-book.md): steps 4

## Interfaces

*No interfaces in the model.*

## Boundary relationships

| Relationship | From | To | Protocol |
|---|---|---|---|
| Checks membership | Loans service | Members API | HTTPS |
| Reads profiles | Library portal | Members API | HTTPS |

## Contracts

| Contract | Provider | Relationships | Realization |
|---|---|---|---|
| [members-api.openapi.yaml](../../../drafted/contracts/membership/members-api.openapi.yaml) | Membership | loans-to-members | [https://example.org/membership/openapi/v1](https://example.org/membership/openapi/v1) |

## Controls and disciplines

| Element | Kind | Name | Description |
|---|---|---|---|
| Membership | discipline | privacy |  |
| Members API | discipline | privacy |  |
| Members database | discipline | privacy |  |

## Decisions

- [ADR-3](../../../drafted/adr/0003-borrowing-needs-membership.md): Borrowing a book needs a valid membership

## Owners

| Role | Owner |
|---|---|
| Engineering | *not yet assigned* |
| Operations team | Library operations |
| Head of operations | Head of operations |
| Hotline | +00 000 000 |

Source: [drafted/specs/components/membership.md](../../../drafted/specs/components/membership.md) · [Contents](../../index.md)

---

*Architecture v1.0.0. Generated from the sources; do not edit.*
