# Bea Backend

Node.js + Express API for the Bea waitlist, referral, and ambassador platform. PostgreSQL with Prisma ORM.

## Setup

1. Install dependencies:
   ```
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your values (database URL, JWT secret, admin credentials, SMTP).
3. Run migrations and seed:
   ```
   npx prisma migrate dev
   npm run seed
   ```
4. Start the server:
   ```
   npm run dev
   ```

If SMTP is not configured, outgoing emails (magic links, invites) are printed to the server console instead.

## Project Structure

```
prisma/            Prisma schema, migrations, seed script
src/
  config/          Environment and database clients
  constants/       Roles, statuses, messages, point rules defaults
  controllers/     Request/response handling
  middlewares/     Auth (JWT + RBAC), validation, rate limiting, errors
  routes/          Express routers per module
  services/        Business logic (auth, waitlist, referrals, ambassadors, email)
  utils/           Shared helpers (errors, tokens, responses)
  validations/     Zod request schemas
```

## Authentication

- **Normal users / ambassadors**: passwordless magic-link login. Links are single-use, SHA-256 hashed at rest, and expire after `MAGIC_LINK_EXPIRY_MINUTES`.
- **Admin**: email/password (bcrypt). Seeded from `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
- Sessions: JWT returned in the response body and set as an httpOnly cookie.
- RBAC: `NORMAL_USER`, `AMBASSADOR`, `ADMIN` enforced by middleware on every protected route.

## API Endpoints

### Auth
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/request-magic-link` | — | Send login link to existing user |
| GET | `/api/auth/verify-magic-link?token=` | — | Exchange magic token for JWT |
| POST | `/api/auth/admin/login` | — | Admin email/password login |
| POST | `/api/auth/logout` | — | Clear auth cookie |
| GET | `/api/auth/me` | any | Current user profile |

### Waitlist
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/waitlist/join` | — | Join waitlist (optional referral code, school, market); sends welcome + magic link |
| GET | `/api/waitlist/status` | user | Position, referral link, invites, points |

### Ambassador Onboarding
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/ambassador/onboarding/validate?token=` | — | Validate invite token |
| POST | `/api/ambassador/onboarding/complete` | — | Activate ambassador account, returns JWT + referral link |

### Admin
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/admin/ambassadors/invite` | admin | Invite ambassador by email |
| GET | `/api/admin/ambassadors/invites` | admin | List invites (filter by status, paginated) |
| DELETE | `/api/admin/ambassadors/invites/:id` | admin | Revoke invite |

### Meta
| Method | Path | Description |
|---|---|---|
| GET | `/api/schools` | Active schools |
| GET | `/api/markets` | Active markets |

## Referral Chain

Every user gets a unique referral code (`datebea.com/link/{code}`). On waitlist join with a referral code the system stores `referred_by_user_id`, `referral_depth`, and `root_ambassador_id` (preserved through unlimited chain depth), records the referral with IP/user-agent, and awards invite points to the referrer through the points ledger. Duplicate emails are rejected and never counted twice.
