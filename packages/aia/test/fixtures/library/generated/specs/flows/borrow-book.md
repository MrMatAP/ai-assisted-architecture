# Flow: Borrow a book

A patron borrows an available book

[![Borrow a book](../../diagrams/flow-borrow-book.svg)](../../diagrams/flow-borrow-book.png)

| # | Step | From | To | Protocol |
|---|---|---|---|---|
| 1 | Choose a book | Patron | Library portal |  |
| 2 | Check availability | Library portal | Catalogue API | HTTPS |
| 3 | Request the loan | Library portal | Loans service | HTTPS |
| 4 | Check the membership | Loans service | Members API | HTTPS |
| 5 | Reserve the copy | Loans service | Catalogue API | HTTPS |
| 6 | Record the loan | Loans service | Loans database | JDBC |
| 7 | Confirm by e-mail | Loans service | City notification gateway | HTTPS |

## User stories
- **US-1** As a patron, I want to borrow an available book.
  - *From:* #3

## Requirements
- **R-1** Only members borrow books.
  - *Success:* no loan without a membership.
  - *From:* ADR-3
- **R-2** A borrowed copy cannot be borrowed twice.
  - *Success:* no double loans in the monthly audit.
  - *From:* ADR-3

## Failure handling

A failed reservation cancels the loan request.

## Notes

## Participating components

- [Catalogue](../components/catalogue.md)
- [Lending](../components/lending.md)
- [Membership](../components/membership.md)

## Requirements and what satisfies them

| Requirement | Text | Satisfied by |
|---|---|---|
| R-1 | Only members borrow books. | [lending/R-1](../components/lending.md) |
| R-2 | A borrowed copy cannot be borrowed twice. | [catalogue/R-1](../components/catalogue.md) |

## Decisions

- [ADR-3](../../../drafted/adr/0003-borrowing-needs-membership.md): Borrowing a book needs a valid membership

## Owners

| Role | Owner |
|---|---|
| Engineering | *not yet assigned* |
| Operations team | Library operations |
| Head of operations | Head of operations |
| Hotline | +00 000 000 |

Source: [drafted/specs/flows/borrow-book.md](../../../drafted/specs/flows/borrow-book.md) · [Contents](../../index.md)

---

*Architecture v1.0.0. Generated from the sources; do not edit.*
