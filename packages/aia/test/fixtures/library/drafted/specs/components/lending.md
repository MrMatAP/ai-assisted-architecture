---
id: lending
kind: component
owners:
  engineering: null
  runtime: { ops_team: null, ops_head: null, hotline: null }
---

## User stories
- **US-1** As a patron, I want to borrow a book online, so that I can collect it later.
  - *From:* #3

## Requirements
- **R-1** A loan is recorded only for a valid membership.
  - *Success:* no loan without a membership in the monthly audit.
  - *From:* ADR-3
  - *Satisfies:* borrow-book/R-1

## Notes
