# Authentication Security Notes

## Registration enumeration (accepted risk)

`POST /api/v1/auth/register` returns distinct `409 Conflict` messages for:

- duplicate email: `An account with this email already exists`
- duplicate phone: `An account with this phone number already exists`

This can allow an attacker to determine whether a specific email or phone is registered.

**Decision:** Left unchanged in Phase 2.2.7.10 to preserve the existing API contract. The client does not currently branch on these specific strings, but future clients or integrations may depend on them.

**Mitigation in place:** IP-based throttling on registration (5 requests/minute).

**Follow-up option:** Return a single generic conflict message in a future breaking API version if product accepts the contract change.

## Login lockout trade-off

Account-based login lockout (`auth:login-lockout:{email}`) is temporary and TTL-bound. A distributed attacker could trigger a short-lived lockout for a victim email. This is intentional abuse control, not a permanent account disable.

## Dev preview endpoints

Email verification and password reset dev-preview routes are available only when `NODE_ENV` is `development` or `test`. All other environments receive `404 Not Found`.
