# Authorization Policy (Phase 2.2.8)

This document describes how authorization is split across the API. It is
intentionally **not** a permission/ACL system — it documents the current
role and ownership model so future changes do not accidentally conflate them.

## Two separate axes

### 1. Staff authorization (RBAC)

Controlled by `@Roles()` + `RolesGuard`, running globally after `JwtAuthGuard`.

| Role | Purpose |
|------|---------|
| `CUSTOMER` | Default account type; marketplace buyer and potential seller |
| `DESIGNER` | Label for fashion professionals; **does not grant seller API access by itself** |
| `ADMIN` | Platform staff; user moderation (block/activate/list) |
| `SUPER_ADMIN` | Platform staff; role management in addition to moderation |

Staff routes live under `/api/v1/admins/...`. Method-level `@Roles()` overrides
controller-level metadata (e.g. role change requires `SUPER_ADMIN` only).

Routes **without** `@Roles()` require authentication only — any signed-in user
may call them. Public routes use `@Public()` and skip JWT validation.

### 2. Seller authorization (ownership)

Seller product management (`/api/v1/seller/products/...`) uses **storefront
ownership**, not `@Roles(Role.DESIGNER)`.

- Any authenticated user with a storefront may manage their listings.
- A `CUSTOMER` may open a storefront and become a seller without a role change.
- `DESIGNER` is a profile/marketing label, not a substitute for ownership checks.
- `SellerProductsService.findOwnedOrFail()` enforces `product.sellerId === userId`.
- Upload delete uses path ownership (`users/{uuid}/...`).

Staff roles do **not** bypass seller ownership on seller routes unless a future
admin-specific path is added explicitly.

## User creation

- Registration and OAuth always create accounts as `CUSTOMER`.
- `CreateUserInput` excludes `role`; the repository forces `Role.CUSTOMER`.
- Privileged roles are assigned only via `PATCH /api/v1/admins/users/:id/role`
  (super admin only).

## Admin moderation policy

### Block / activate (`ADMIN`, `SUPER_ADMIN`)

| Rule | Result |
|------|--------|
| Target is `ADMIN` or `SUPER_ADMIN` | 403 — staff not moderatable here |
| Actor blocks their own account | 403 — self-block forbidden |
| Target is `CUSTOMER` or `DESIGNER` | Allowed |

Activation rules mirror block rules (staff targets rejected; self-activation of
another account unchanged).

### Role management (`SUPER_ADMIN` only)

| Rule | Result |
|------|--------|
| Assign `super_admin` | 400 — rejected by DTO |
| Change own role | 403 |
| Target is existing `SUPER_ADMIN` | 403 |
| Assign same role as current | 400 |
| Assign `customer`, `designer`, or `admin` | Allowed when rules above pass |

On block or role change: sessions revoked + `tokensInvalidBefore` set so stale
JWT role claims are rejected by `JwtStrategy`.

## JWT role consistency

Access tokens carry a `role` claim. `JwtStrategy` compares `payload.role` to
`user.role` on every request. A token issued before a role change is rejected
with 401 even if the claim has not expired.

## Audit

Privileged admin mutations write append-only audit rows. The actor is always
taken from `@CurrentUser()` (JWT), never from the request body.
