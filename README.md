# NaijaStyleHub

Nigerian fashion e-commerce marketplace — Agbada, Kaftan, Senator, Ankara,
Lace, ready-to-wear and accessories, from verified designers.

```
naijastylishhub/
├── client/   Next.js 16 storefront (App Router, Tailwind v4, TanStack Query)
└── server/   NestJS API (PostgreSQL/Neon, Redis Cloud, TypeORM, JWT)
```

## Brand

The single source of brand identity is **Naija Violet `#7C3AED`** (Tailwind
`violet-600`). Every other purple in the product is a tint or shade of it.

| Token        | Hex       | Use                          |
| ------------ | --------- | ---------------------------- |
| `brand-600`  | `#7C3AED` | Primary — buttons, links     |
| `brand-700`  | `#6D28D9` | Primary hover                |
| `brand-800`  | `#5B21B6` | Primary pressed, headings    |
| `brand-500`  | `#8B5CF6` | Focus ring, dark-mode primary |
| `brand-200`  | `#DDD6FE` | Soft accent, borders         |
| `brand-50`   | `#F5F3FF` | Secondary surface            |
| `highlight`  | `#A855F7` | Sale badges, active nav      |
| `background` | `#FAF5FF` | Page background              |
| `foreground` | `#1E1B4B` | Body text                    |
| `success`    | `#008751` | Green of the Nigerian flag   |

Tokens live in `client/src/app/globals.css`; the TypeScript mirror used for
Open Graph images and meta tags is `client/src/config/brand.ts`. Components
must consume the semantic tokens (`bg-primary`, `border-border`) rather than
hex values.

## Getting started

Both apps need their own environment file.

```bash
# API
cd server
cp .env.example .env      # fill in DATABASE_URL, REDIS_URL and both JWT secrets
npm install
npm run start:dev         # http://localhost:5000

# Storefront
cd client
cp .env.example .env.local
npm install
npm run dev               # http://localhost:3000
```

Both JWT secrets must be at least 32 characters and must differ from each
other. Generate them with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

### Transactional email (Resend)

Development and test use `EMAIL_PROVIDER=preview`, which captures verification
and password-reset links in memory (see the auth dev-preview endpoints) without
calling an external provider.

Production uses Resend for real delivery:

1. Create a [Resend](https://resend.com) account.
2. Add and verify your sending domain in the Resend dashboard.
3. Create a Resend API key and store it **only** in server environment
   variables (`RESEND_API_KEY`). Never expose it to the Next.js client.
4. Set `EMAIL_PROVIDER=resend` (this is the production default when unset).
5. Set `EMAIL_FROM` to an address on your verified domain, for example
   `NaijaStyleHub <no-reply@yourdomain.com>`.
6. Set `FRONTEND_URL` to your public storefront origin. Email links are built
   from this value (`/verify-email?token=…`, `/reset-password?token=…`).

Do not commit real API keys or put `NEXT_PUBLIC_RESEND_API_KEY` in the client.

### Database schema

`DATABASE_SYNCHRONIZE=true` lets TypeORM create and alter tables to match the
entities, which is convenient while the domain model is moving. It is ignored
when `NODE_ENV=production`. Switch to generated migrations before deploying.

## API surface

- Swagger UI — `http://localhost:5000/api/docs`
- Health — `GET /api/v1/health` (reports PostgreSQL and Redis status)
- All routes are versioned under `/api/v1` and authenticated by default;
  public endpoints opt out with the `@Public()` decorator.

### Authentication

Access tokens last 15 minutes; refresh tokens last 7 days and are **single
use**. Each refresh rotates the token and writes a new Redis session. A
refresh token presented twice is treated as a replay and every session for
that account is revoked.

```
POST   /api/v1/auth/register
POST   /api/v1/auth/login
POST   /api/v1/auth/refresh
POST   /api/v1/auth/logout
POST   /api/v1/auth/logout-all
GET    /api/v1/auth/sessions
DELETE /api/v1/auth/sessions/:tokenId
GET    /api/v1/users/me
```

## Architecture

PostgreSQL is the source of truth. Redis is the speed and shared-state layer —
sessions, caching, rate limiting — never the system of record. NestJS holds
business logic, Next.js holds the user experience, and TanStack Query owns
server state on the client.

Because sessions live in Redis and access tokens are short lived and
self-contained, API instances stay stateless and can be scaled horizontally
behind a load balancer.
