---
id: catalogue
kind: component
owners:
  engineering: null
  runtime: { ops_team: null, ops_head: null, hotline: null }
---

## User stories
- **US-1** As a patron, I want to see whether a copy is available.
  - *From:* #3

## Requirements
- **R-1** A reserved copy is no longer shown as available.
  - *Success:* availability is correct within 5 s of a reservation.
  - *From:* ADR-3
  - *Satisfies:* borrow-book/R-2

## Notes
