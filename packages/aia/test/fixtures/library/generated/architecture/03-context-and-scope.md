# 3. Context and Scope

<!-- arc42 §3: invented example -->

Patrons and librarians use the portal; the city provides sign-in and notifications.

[![Library lending: system context](../diagrams/context.svg)](../diagrams/context.png)

| Partner | Direction | What | Protocol | Inside |
|---|---|---|---|---|
| City identity provider | out | Signs users in | OIDC | Library portal |
| City notification gateway | out | Sends reminders | HTTPS | Loans service |
| Librarian | in | Manages loans |  | Library portal |
| Patron | in | Borrows books |  | Library portal |
| Payment provider | out | Charges late fees | HTTPS | Loans service |

[← Constraints](02-constraints.md) · [Contents](../index.md) · [Solution Strategy →](04-solution-strategy.md)

---

*Architecture v1.0.0. Generated from the sources; do not edit.*
