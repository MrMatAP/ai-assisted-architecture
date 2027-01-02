# 6. Runtime View

<!-- arc42 §6: invented example -->

The main flow is borrowing a book.

### Borrow a book

A patron borrows an available book

[![Borrow a book](../diagrams/flow-borrow-book.svg)](../diagrams/flow-borrow-book.png)

| # | Step | From | To |
|---|---|---|---|
| 1 | Choose a book | Patron | Library portal |
| 2 | Check availability | Library portal | Catalogue API |
| 3 | Request the loan | Library portal | Loans service |
| 4 | Check the membership | Loans service | Members API |
| 5 | Reserve the copy | Loans service | Catalogue API |
| 6 | Record the loan | Loans service | Loans database |
| 7 | Confirm by e-mail | Loans service | City notification gateway |

Spec: [borrow-book](../specs/flows/borrow-book.md)

[← Building Block View](05-building-block-view.md) · [Contents](../index.md) · [Deployment View →](07-deployment-view.md)

---

*Architecture v1.0.0. Generated from the sources; do not edit.*
