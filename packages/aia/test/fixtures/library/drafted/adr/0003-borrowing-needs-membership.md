---
id: ADR-3
date: 2026-12-01
issue: 3
author: lead-login
claimed_by: lead-login
contributors: []
introduces: [lending, catalogue, membership, borrow-book]
concerns: []
---

# Borrowing a book needs a valid membership

Only members may borrow, so the loans service checks the membership before it records a loan.
