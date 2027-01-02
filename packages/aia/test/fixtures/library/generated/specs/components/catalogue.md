# Catalogue

Component: the books

[![Catalogue](../../diagrams/element-catalogue.svg)](../../diagrams/element-catalogue.png)

## User stories
- **US-1** As a patron, I want to see whether a copy is available.
  - *From:* #3

## Requirements
- **R-1** A reserved copy is no longer shown as available.
  - *Success:* availability is correct within 5 s of a reservation.
  - *From:* ADR-3
  - *Satisfies:* borrow-book/R-2

## Notes

## Flows

- [Borrow a book](../flows/borrow-book.md): steps 2, 5; satisfies borrow-book/R-2

## Interfaces

*No interfaces in the model.*

## Boundary relationships

| Relationship | From | To | Protocol |
|---|---|---|---|
| Reserves copies | Loans service | Catalogue API | HTTPS |
| Searches books | Library portal | Catalogue API | HTTPS |

## Contracts

| Contract | Provider | Relationships | Realization |
|---|---|---|---|
| [catalogue-api.openapi.yaml](../../../drafted/contracts/catalogue/catalogue-api.openapi.yaml) | Catalogue | loans-to-catalogue | *Not yet provided* |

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

Source: [drafted/specs/components/catalogue.md](../../../drafted/specs/components/catalogue.md) · [Contents](../../index.md)

---

*Architecture v1.0.0. Generated from the sources; do not edit.*
