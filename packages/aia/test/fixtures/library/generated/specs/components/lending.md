# Lending

Component: loans and the portal

[![Lending](../../diagrams/element-lending.svg)](../../diagrams/element-lending.png)

## User stories
- **US-1** As a patron, I want to borrow a book online, so that I can collect it later.
  - *From:* #3

## Requirements
- **R-1** A loan is recorded only for a valid membership.
  - *Success:* no loan without a membership in the monthly audit.
  - *From:* ADR-3
  - *Satisfies:* borrow-book/R-1

## Notes

## Flows

- [Borrow a book](../flows/borrow-book.md): steps 1, 2, 3, 4, 5, 6, 7; satisfies borrow-book/R-1

## Interfaces

*No interfaces in the model.*

## Boundary relationships

| Relationship | From | To | Protocol |
|---|---|---|---|
| Manages loans | Librarian | Library portal |  |
| Reserves copies | Loans service | Catalogue API | HTTPS |
| Checks membership | Loans service | Members API | HTTPS |
| Sends reminders | Loans service | City notification gateway | HTTPS |
| Charges late fees | Loans service | Payment provider | HTTPS |
| Borrows books | Patron | Library portal |  |
| Searches books | Library portal | Catalogue API | HTTPS |
| Signs users in | Library portal | City identity provider | OIDC |
| Reads profiles | Library portal | Members API | HTTPS |

## Contracts

| Contract | Provider | Relationships | Realization |
|---|---|---|---|
| [catalogue-api.openapi.yaml](../../../drafted/contracts/catalogue/catalogue-api.openapi.yaml) | Catalogue | loans-to-catalogue | *Not yet provided* |
| [members-api.openapi.yaml](../../../drafted/contracts/membership/members-api.openapi.yaml) | Membership | loans-to-members | [https://example.org/membership/openapi/v1](https://example.org/membership/openapi/v1) |

## Controls and disciplines

*None.*

## Decisions

- [ADR-3](../../../drafted/adr/0003-borrowing-needs-membership.md): Borrowing a book needs a valid membership

## Owners

| Role | Owner |
|---|---|
| Engineering | *not yet assigned* |
| Operations team | Library operations |
| Head of operations | Head of operations |
| Hotline | +00 000 000 |

Source: [drafted/specs/components/lending.md](../../../drafted/specs/components/lending.md) · [Contents](../../index.md)

---

*Architecture v1.0.0. Generated from the sources; do not edit.*
