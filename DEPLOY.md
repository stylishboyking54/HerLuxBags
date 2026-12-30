# Deploying HerLuxBags

The storefront reads products, stock and orders from Supabase, and checkout runs
inside a Postgres function. So the database has to exist and be reachable
before a deploy is worth anything — otherwise every product page 500s.

Order of work: **1 → 2 → 3 → 4 → 5 → 6**. Steps 1–4 are the ones that block.

---

## 1. Point the app at a real Supabase project

The app is already pointed at the current project:

```
NEXT_PUBLIC_SUPABASE_URL=https://yrobjcxbsuqeldgvqeku.supabase.co
```

That project was created empty — it has no tables yet, so steps 2 and 3 are what
give it a schema and an administrator.

If you ever need to swap projects, the values live in `.env` (`.env.example`
documents each one):

| Variable | Where it is used |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | browser + server |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | browser + server |
| `SUPABASE_SERVICE_ROLE_KEY` | server only — admin routes, checkout |
| `RECEIPT_SECRET` | server only — signs receipt links |

The two `sb_` keys come from **dashboard → Project Settings → API**. Generate
the receipt secret fresh, do not reuse a key:

```bash
openssl rand -hex 32
```

`.env` is gitignored and has never been committed. Keep it that way.

Verify locally before deploying anything:

```bash
npm run dev
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/shop
```

`200` means the database is reachable. An empty shop is fine at this stage —
that just means no products are published yet. A 500 means steps 2 and 3 are
not done.

## 2. Create the schema

Run **one file** in **dashboard → SQL Editor → New query → Run**:

```
db/INITIAL_SCHEMA.sql
```

That single file contains everything: `FULL_SETUP.sql` (schema, RLS policies,
storage bucket, default business settings) followed by migration 12 (the atomic
checkout functions). Every statement in it is idempotent, so re-running it on a
partly-created database is safe.

Migration 12 is in there because it is required, not optional: checkout calls
`place_herlux_order`, and the storefront reads `products.reserved_quantity`.
Without it, product pages show no stock and `/api/checkout` returns 500.

Migration 13 (retire `product_variants`) is deliberately excluded — it drops a
table and is optional. Leaving `product_variants` in place is harmless, because
nothing in the app reads it.

<details>
<summary>Running the pieces separately instead</summary>

In **dashboard → SQL Editor**, run these two, in this order:

1. `supabase/FULL_SETUP.sql`
2. `supabase/migrations/20261221_12_atomic_checkout_reservations.sql`

Then optionally `supabase/migrations/20261221_13_retire_product_variants.sql`
(read its header comment first — it is destructive).

</details>

### Confirm the schema landed

In the SQL Editor:

```sql
select p.proname
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'place_herlux_order', 'confirm_herlux_order', 'cancel_herlux_order',
    'release_herlux_reservation', 'release_expired_herlux_reservations',
    'herlux_available_quantity', 'herlux_order_payload', 'is_admin'
  )
order by 1;
```

All eight must come back. Then check the columns checkout writes:

```sql
select column_name from information_schema.columns
where table_schema = 'public' and table_name = 'products'
  and column_name = 'reserved_quantity';

select column_name from information_schema.columns
where table_schema = 'public' and table_name = 'orders'
  and column_name in ('reservation_active','reservation_expires_at',
                      'reservation_released_at','idempotency_key','lead_source');
```

Six rows total. Fewer means step 2 did not complete.

## 3. Create the first admin

An administrator is two things: a Supabase Auth user (email and password) and a
row in `public.admin_profiles` (which the app actually checks). The row is
plain SQL; the auth user is not, so a script does both.

From the project root, after step 2:

```bash
node db/create-admin.mjs you@example.com "Your Name" "your-password"
```

It creates the auth user (confirmed, so it can sign in straight away), writes
the `admin_profiles` row with `role=owner` and `is_active=true`, and prints the
result. Re-running it for the same email is safe — it reuses the account and
resets the password, so it doubles as the "make this person an admin" command.

Then sign in at `/admin/login`. A 403 there means the `admin_profiles` row is
missing, its email differs from the auth user's, or `is_active` is false.

<details>
<summary>Doing it by hand instead</summary>

**a.** Dashboard → **Authentication → Users → Add user**. Use the email you
want to sign in with, set a password, and tick **Auto Confirm User** —
otherwise the account sits unconfirmed and cannot sign in.

**b.** In **SQL Editor**:

```sql
insert into public.admin_profiles (email, name, role)
values ('you@example.com', 'Your Name', 'owner')
on conflict (email) do nothing;
```

The email must match the auth user exactly. On first successful login
`verifyAdminToken` binds the auth UID onto that row (`src/lib/adminGuard.ts:54`),
so later logins are checked by UID rather than by email.

</details>

## 4. Publish products

With the admin session active:

```bash
curl -X POST http://localhost:3000/api/admin/products/seed \
  -H "Authorization: Bearer <admin-access-token>"
```

Or use the dashboard: **Admin → Products**, adding each bag and shoe with its
real price and on-hand count, uploading photos as you go. Uploads land in the
public `product-images` Supabase Storage bucket, which step 2 created.

The seed route imports the demo catalog with placeholder stock. It is a way to
see the storefront work end to end, not a way to go live — overwrite the prices
and counts before advertising the site.

Availability shown to shoppers is `stock_quantity − reserved_quantity`, not the
raw count (`src/lib/catalog.ts:58`). Confirmed orders deduct stock through
`confirm_herlux_order`; abandoned requests release their hold after 12 hours.

## 5. Deploy

Both platforms deploy from GitHub, so push first:

```bash
git push origin main
```

`NEXT_PUBLIC_*` variables are inlined into the bundle **at build time** — and not
only into the browser bundle. Verified locally: overriding them in the process
environment of a running `npm start` had no effect, because the values the server
code uses were already baked in during `next build`.

So:

- Set all four variables on the platform **before** the first deploy. A build
  made without them produces a storefront that cannot reach the database.
- Changing `NEXT_PUBLIC_SUPABASE_URL` or the anon key afterwards needs a
  **rebuild**, not a restart. On Render use *Manual Deploy → Clear build cache &
  deploy*; on Vercel, redeploy with the new value. Editing the variable and
  restarting the instance leaves the old URL in place.
- `SUPABASE_SERVICE_ROLE_KEY` and `RECEIPT_SECRET` are read at runtime, so those
  two do take effect on a restart.

### Vercel

1. Import the `stylishboyking54/HerLuxBags` repo. Vercel detects Next.js;
   `vercel.json` pins the framework and `npm ci`.
2. **Settings → Environment Variables** — add all four to **Production** and
   **Preview**.
3. Node comes from `.nvmrc` (22). Next 16 needs ≥ 20.9.
4. Deploy, then open the project URL and check `/shop`.

Point a custom domain at the deployment from **Settings → Domains**.

### Render

`render.yaml` is a blueprint: **New → Blueprint**, pick the repo, and the build
command, start command, Node version and health-check path arrive with it.

Fill in the four variables in the blueprint flow. They are declared
`sync: false` in `render.yaml`, so Render takes them from the dashboard rather
than from the file and never overwrites what you typed.

The free plan sleeps the service after inactivity, which drops in-memory state.
For a storefront that is tolerable — carts live in `localStorage` and orders live
in Postgres — but the first request after a sleep costs a cold start.

### Which one to pick

They are equivalent for this app. One difference worth knowing: the checkout and
order-tracking throttles in `src/lib/rateLimit.ts` count requests in process
memory. On Render's single persistent instance that works as intended. On
Vercel's serverless functions every invocation starts a fresh bucket, so the
limit does not actually bind. It is a deterrent against casual guessing, not an
access-control boundary either way — but if the throttle matters to you, deploy
to Render, or move the counters to Postgres or Redis.

## 6. After the first deploy

Check these in order. Each one maps to a failure mode described above.

| Check | Expected |
|---|---|
| `GET /shop` | 200, real products from the database |
| `GET /admin/login` → sign in | lands on the dashboard |
| Add a product in the dashboard | appears on `/shop` |
| Upload a photo | renders via `*.supabase.co` through `next/image` |
| Place a test request | 201, reference `HLB-YYYYMMDD-XXXXXX`, WhatsApp link opens prefilled |
| `GET /receipts/<ref>?token=<token>` | renders |
| `POST /api/orders/track` with ref + phone | returns the order |
| Confirm the order in the dashboard | `stock_quantity` drops, `inventory_movements` gains a `sale` row |
| Cancel a confirmed order | stock returns, a `return` row appears |

Then check the negative path once: point a preview deploy at a wrong
`NEXT_PUBLIC_SUPABASE_URL` and confirm the storefront never shows demo products.

What that looks like now, verified locally: the page returns **200** and streams
the skeleton from `src/app/loading.tsx`, then the "Temporarily Unavailable"
panel from `src/app/error.tsx` replaces it once the query rejects. The error
digest reaches the client in the flight payload, so the panel can show the
reference a support request needs.

That 200 is deliberate and it depends on `loading.tsx` existing. Without a
Suspense boundary at the root, Next has nothing to fall back to during server
render and returns its bare error shell (`<html id="__next_error__">`) with a
500 instead — which is what this repo did before that file was added. Deleting
`src/app/loading.tsx` would silently regress the outage experience back to a
raw 500.

Rendering invented inventory during an outage is the failure
`CatalogUnavailableError` exists to prevent, and it holds: no demo product name
appears in the response while the database is unreachable.

One consequence of a wrong host worth knowing: DNS resolution fails slowly, so
each affected page takes roughly 7 seconds to reach its error state. A
reachable-but-wrong project (401/404) fails fast instead.

## Notes on things that are intentionally not wired

- **No payment gateway.** HerLuxBags takes purchase requests; the sale closes on
  WhatsApp. `business_settings.meta.whatsappNumber` (default `233557582114`) is
  the order line, editable from Admin → Settings.
- **Delivery fees are not charged in-app.** `orders.delivery_fee` stays 0 until
  an admin records a negotiated figure on a confirmed order. The three delivery
  methods in `src/lib/delivery.ts` describe turnaround only and carry no price.
- **Receipt links expire after 7 days** (`src/lib/receiptToken.ts`), then the
  customer re-verifies by phone with their order reference and WhatsApp number.