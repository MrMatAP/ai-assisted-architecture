---
id: borrow-book
kind: flow
owners:
  engineering: null
  runtime: { ops_team: null, ops_head: null, hotline: null }
---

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
