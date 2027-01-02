# 5. Building Block View

<!-- arc42 §5: invented example -->

Lending, catalogue and membership each own their data.

[![Library lending: building blocks](../diagrams/overview.svg)](../diagrams/overview.png)

| Component | Responsibility | Parts | Spec |
|---|---|---|---|
| Catalogue | Component: the books | Catalogue API, Catalogue database | [catalogue](../specs/components/catalogue.md) |
| Lending | Component: loans and the portal | Library portal, Loans database, Loans service | [lending](../specs/components/lending.md) |
| Membership | Component: members | Members API, Members database | [membership](../specs/components/membership.md) |

### Contracts

| Contract | Provider | Relationships | Realization |
|---|---|---|---|
| [catalogue-api.openapi.yaml](../../drafted/contracts/catalogue/catalogue-api.openapi.yaml) | Catalogue | loans-to-catalogue | *Not yet provided* |
| [members-api.openapi.yaml](../../drafted/contracts/membership/members-api.openapi.yaml) | Membership | loans-to-members | [https://example.org/membership/openapi/v1](https://example.org/membership/openapi/v1) |

[← Solution Strategy](04-solution-strategy.md) · [Contents](../index.md) · [Runtime View →](06-runtime-view.md)

---

*Architecture v1.0.0. Generated from the sources; do not edit.*
