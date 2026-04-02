# Subscription + credits monorepo (Turborepo)

Production-oriented Turborepo layout with an Express API, Vite + React client, MySQL (`mysql2`), and Stripe (Checkout + webhooks). Discount rules: **Black Friday / DB-driven sale** (automatic, first invoice only, no coupon stacking), **manual coupons** (first invoice only, one redemption per user), **renewals at full price** (Stripe `duration: once` coupons).

## Structure

```
apps/
  api/     Express backend
  web/     Vite + React (JavaScript)
packages/
  config/  Env helpers (no dotenv; apps load `.env`)
  db/      mysql2 pool + repositories + `schema.sql` / `seed.sql`
  types/   Shared constants (transaction types, durations)
```

Reusable integration code lives under `apps/api/src/services/` (exported from `services/index.js` for drop-in use elsewhere).

## Prerequisites

- Node.js 18+
- MySQL (MAMP socket path is supported via `DB_SOCKET`)
- Stripe account (secret key, webhook signing secret, Product/Price IDs for plans and credit pack)

## Environment

### Backend — `apps/api/.env`

Copy from `apps/api/.env.example` and fill in real values:

| Variable | Purpose |
| --- | --- |
| `DB_*`, `DB_SOCKET` | MySQL connection (use `DB_SOCKET` for MAMP) |
| `STRIPE_SECRET_KEY` | Stripe secret API key |
| `STRIPE_WEBHOOK_SECRET` | Signing secret from Stripe Dashboard → Webhooks |
| `STRIPE_CREDITS_PRICE_ID` | One-time Stripe Price ID for buying credits |
| `CREDITS_PER_PACK` | Credits granted per credit-pack purchase |
| `JWT_SECRET` | Sign JWTs after login / registration |
| `ADMIN_SECRET` | Secret for admin sale API + `/update-sale-date` page (header `X-Admin-Key`) |
| `PORT`, `API_URL`, `APP_URL`, `CORS_ORIGIN` | Server URL and CORS |
| `OPENAPI_SERVER_URL` | Optional; overrides Swagger `servers[0].url` (defaults to `openapi.json` value) |

### Frontend — `apps/web/.env`

| Variable | Purpose |
| --- | --- |
| `VITE_STRIPE_PUBLIC_KEY` | Publishable key (reserved for future Stripe.js usage; Checkout is server-driven) |
| `VITE_API_URL` | Base URL of the API (e.g. `http://localhost:3001`) |

## Database

1. Create the schema:

   ```bash
   mysql -u root -p < packages/db/schema.sql
   ```

2. Seed plans and sample data (replace `stripe_price_id` values with your real Stripe Price IDs first):

   ```bash
   mysql -u root -p subscription_app < packages/db/seed.sql
   ```

The `users` table includes `password_hash` (not in the original bullet list) so registration can be implemented securely.

## Stripe setup

1. Create **six recurring Prices** matching the six plans in `seed.sql` and update `plans.stripe_price_id` in MySQL.
2. Create a **one-time Price** for credit packs; set `STRIPE_CREDITS_PRICE_ID` in `apps/api/.env`.
3. Add a webhook endpoint pointing to `POST https://<your-api>/webhook` and subscribe to at least:
   - `checkout.session.completed`
   - `invoice.payment_succeeded`
4. Local testing:

   ```bash
   stripe listen --forward-to localhost:3001/webhook
   ```

   Use the printed `whsec_...` value as `STRIPE_WEBHOOK_SECRET` while developing.

### Error: `No such price` or placeholder `price_REPLACE_…`

Stripe only accepts **Price IDs that exist in the same Stripe account and mode** (test vs live) as `STRIPE_SECRET_KEY`.

**Fastest fix (automated):** create the six recurring prices in Stripe and update MySQL in one step:

```bash
cd apps/api
# set STRIPE_SECRET_KEY=sk_test_... in apps/api/.env first
npm run stripe:seed-prices          # prints SQL
npm run stripe:seed-prices:apply    # same + writes to DB (uses DB_* from .env)
```

**Manual:** In [Stripe Dashboard](https://dashboard.stripe.com/) → **Products**, add **recurring** prices for each plan, copy each `price_…` ID, then `UPDATE plans SET stripe_price_id = 'price_…' WHERE …` (see `packages/db/update-stripe-price-ids.example.sql`).

Also set `STRIPE_CREDITS_PRICE_ID` to a **one-time** Price ID for credit packs (create a separate one-time price in Stripe).

The API returns a **400** with a short hint if a placeholder ID is still in the database or Stripe rejects a price.

## API documentation (Swagger)

With the API running:

| URL | Description |
| --- | --- |
| [http://localhost:3001/api-docs](http://localhost:3001/api-docs) | Swagger UI (all routes, auth schemes, schemas) |
| [http://localhost:3001/openapi.json](http://localhost:3001/openapi.json) | OpenAPI 3.0 JSON (for codegen / Postman import) |

Spec file: `apps/api/openapi.json`. If `API_URL` is set in the environment, the Swagger “Servers” dropdown uses that base URL.

## Scripts

| Command | Description |
| --- | --- |
| `npm install` | Install all workspaces |
| `npm run dev` | Run `dev` in parallel (API + web via Turborepo) |
| `npm run build` | Build the web app |
| `npm test` | Run Vitest in `api` and `web` |

Individual apps:

- API: `cd apps/api && npm run dev` (Node `--watch`)
- Web: `cd apps/web && npm run dev` (Vite on port 5173)

## Frontend routes

| Path | Description |
| --- | --- |
| `/` | Dashboard (plans, subscription, credits, checkout) — requires login |
| `/login` | Sign in |
| `/register` | Create account |
| `/update-sale-date` | Admin: edit sale window (requires `ADMIN_SECRET`; never embed in frontend env) |

## API routes

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | No | Register; returns JWT |
| `POST` | `/auth/login` | No | Login; returns JWT |
| `GET` | `/plans` | No | List plans + `sale` object when a sale is **live** (same rules as checkout) |
| `GET` | `/admin/sale` | `X-Admin-Key` | Read configured sale row (`ADMIN_SECRET`) |
| `PUT` | `/admin/sale` | `X-Admin-Key` | Update/create sale window (`startDate`, `endDate`, `active`, `percentOff`, `name`) |
| `POST` | `/create-checkout-session` | Bearer | Subscription Checkout URL |
| `POST` | `/apply-coupon` | Bearer | Validate coupon (no redemption until paid) |
| `POST` | `/buy-credits` | Bearer | One-time credits Checkout URL |
| `GET` | `/subscription` | Bearer | Latest subscription + credit balance |
| `POST` | `/webhook` | Stripe signature | Stripe webhooks (raw body) |

## Discount behavior (summary)

- **Black Friday / sale row** (`discounts`: `is_black_friday = 1`, `active = 1`, within `start_date` / `end_date`): applied automatically at Checkout via a Stripe coupon with `duration: once` (first invoice only). Cannot be combined with a manual coupon.

### Turn the sale on today (any weekday)

The app does not care if the calendar says “Friday” or “Thursday”: only `active`, `start_date`, and `end_date` matter. To go live **today** instead of tomorrow, either:

1. **Existing database** — run:

   ```bash
   mysql -u root -p subscription_app < packages/db/sale-launch-today.sql
   ```

   That sets `start_date = CURDATE()`, `end_date = CURDATE() + 7 days`, and `active = 1` for rows with `is_black_friday = 1`.

2. **Manual tweak** — `UPDATE discounts SET active = 1, start_date = CURDATE(), end_date = ... WHERE id = ?;`

3. **Admin UI** — open `/update-sale-date`, enter `ADMIN_SECRET`, load/save. The storefront reads **`GET /plans`** each visit: when the window ends or `active` is off, `sale` is omitted and list prices show without a discount.

Fresh installs from the current `seed.sql` already include an example sale window starting **2026-04-02** (Thursday) with `active = 1`; change dates in SQL if your launch day differs.
- **Coupons** (`coupons` table): passed as `couponCode` on `/create-checkout-session` or validated via `/apply-coupon`. Redemption is recorded in `coupon_redemptions` after successful `checkout.session.completed` when `metadata.couponId` is set.
- **Renewals**: `invoice.payment_succeeded` with `billing_reason === subscription_cycle` updates the period, logs a `renewal` transaction, and grants plan credits again. Stripe charges full price (no `once` discount on renewals).

## Debugging

VS Code / Cursor: use **Run and Debug** → **API: debug** (Node) or **Web: Chrome** (Vite must be running). Compound **API + Web** starts both (start Vite separately if needed).

## Testing

- `apps/api/tests/health.test.js` — Supertest smoke test for `/health` (no DB).
- `apps/web/src/smoke.test.js` — Vitest sanity check.

Extend with integration tests against a test DB and Stripe test mode as needed.
