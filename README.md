# Craftsy — Your Vision. Our Creators.

Craftsy is a production-ready creative services marketplace for India. Customers
discover vetted video editors, graphic designers, thumbnail artists and photo
retouchers, buy from three-tier packages with transparent INR pricing, pay
through Razorpay, and collaborate with creators on a shared order page. Creators
run their own studio (services, orders, portfolio, earnings) and admins moderate
the marketplace.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 ·
shadcn/ui · Supabase (Postgres, Auth, Storage, RLS) · Razorpay · React Hook Form
+ Zod.

---

## Quick start

### 1. Environment variables

Copy `.env.example` to `.env.local` (v0 writes project variables into
`.env.development.local` automatically) and fill in:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon (publishable) key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key for payment confirmation, admin console and demo auth helpers |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Razorpay key id used by Checkout |
| `RAZORPAY_KEY_SECRET` | Server-only Razorpay secret (signature verification, refunds) |
| `RAZORPAY_WEBHOOK_SECRET` | Optional: verifies `/api/payments/razorpay/webhook` |
| `NEXT_PUBLIC_SITE_URL` | Canonical origin for metadata and auth emails |
| `ADMIN_EMAILS` | Optional comma-separated bootstrap admin emails |

> **Demo mode:** the public catalog (home, services, categories, creators) has a
> bundled demo dataset in `lib/demo/catalog.ts` so the site renders beautifully
> before Supabase is connected. Auth, orders, uploads and dashboards require
> Supabase; the UI tells you exactly which variable is missing.

### 2. Supabase

1. Create (or connect) a Supabase project and put its keys in the env vars.
2. In the Supabase SQL editor, run the migrations **in order**:
   1. `supabase/migrations/0001_schema.sql` — tables, constraints, indexes, RLS enabled
   2. `supabase/migrations/0002_functions.sql` — helpers, triggers, order state machine, `list_orders()` RPC
   3. `supabase/migrations/0003_policies.sql` — grants, column-level privileges, RLS policies, read views
   4. `supabase/migrations/0004_storage.sql` — buckets (`avatars`, `service-media`, `portfolios`, `order-files`) and object policies
   5. `supabase/seed.sql` — the 7 service categories
3. **Auth → URL Configuration**: set the Site URL to your deployed origin and add
   `https://<origin>/auth/callback` to the redirect URLs. Email/password is the
   only sign-in method.
4. **Email confirmation**: on by default. Either confirm accounts through the
   emailed link or turn confirmation off in Auth → Providers → Email for local
   testing.
5. **Admin access**: create your account through `/signup`, then run

   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```

   and open `/admin`.
6. **Optional demo marketplace**: `supabase/seed-demo.sql` inserts six creators,
   eight services with packages, portfolios, five sample orders and reviews. It
   expects the email addresses listed at the top of the file to exist as
   accounts first (create them with the sign-up form; edit the variables if you
   use different emails). Without it, the site falls back to the bundled demo
   catalog until real creators publish services.

### 3. Razorpay

1. Add `NEXT_PUBLIC_RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` (Dashboard →
   Settings → API Keys).
2. Recommended webhook: point `https://<origin>/api/payments/razorpay/webhook`
   at `payment.captured`, `payment.failed` and `order.paid`, and set
   `RAZORPAY_WEBHOOK_SECRET`.

Payments are verified twice: the checkout callback verifies the HMAC signature
**and** re-fetches the payment from Razorpay to compare order id, amount and
currency before marking the order paid. The webhook repeats the same checks for
deliveries where the customer closed the tab. Cancelling a paid order triggers a
full Razorpay refund before the order is marked refunded.

### 4. Run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm run lint
```

---

## What's inside

### Public pages

| Route | Description |
| --- | --- |
| `/` | Hero, search, categories, featured & popular services, featured creators, best sellers, how it works, testimonials, creator CTA |
| `/services` | Full listing with search, category, sort (`popular`, `rating`, `price_asc`, `price_desc`, `newest`) |
| `/services/[id]` | Gallery, description, creator card, package selector (Basic/Standard/Premium), reviews, sticky checkout panel |
| `/categories/[slug]` | Category landing page with its services |
| `/creators`, `/creators/[id]` | Creator directory and profile (bio, skills, stats, services, portfolio, reviews) |
| `/login`, `/signup`, `/auth/callback`, `/auth/error` | Email + password auth routed through Supabase server actions |
| `/become-a-creator` | Creator onboarding + application status |
| `/checkout/[serviceId]?package=…` | Brief, reference file uploads and order placement (sign-in required) |
| `/suspended` | Blocked-account notice |

### Customer dashboard (`/dashboard`)

Overview stats & notifications · order list with status filters · order detail
with timeline, brief, files (signed URLs), conversation, payment (Razorpay),
revision requests, approval, review and cancellation · profile settings with
avatar upload.

### Creator studio (`/creator`)

Onboarding is via `/become-a-creator`. Once applied (status starts `pending`):

- `/creator/dashboard` — earnings, pending clearance, orders needing action
- `/creator/services` — create/edit/publish/pause/delete services
- `/creator/services/new`, `/creator/services/[id]/edit` — full editor with three packages, pricing, delivery, revisions, features, thumbnail and gallery uploads
- `/creator/orders`, `/creator/orders/[id]` — accept, start, deliver (file uploads), respond to revisions, message customer
- `/creator/portfolio` — add/remove images or videos shown on the public profile
- `/creator/earnings` — per-order breakdown: order total, 15% platform fee, 85% creator share
- `/creator/profile` — headline, bio, city, skills

### Admin console (`/admin`, requires profile role `admin`)

Overview KPIs and pending applications · users (search, role change, suspend) ·
creators (approve/reject) · services (publish/pause/flag/delete) · orders
(GMV, commission, payouts) · reviews (hide/delete).

---

## Business rules

### Order workflow

```
pending ──(creator)──▶ accepted ──(creator)──▶ in_progress ──(creator)──▶ delivered
   │                       │                                                │
   │                       └────────────(creator cancels)                    ├─(customer)─▶ completed
   └──(customer/creator cancels)                                             └─(customer)─▶ revision_requested
                                                                                    │
                                                              revision_requested ──(creator)──▶ delivered / in_progress
```

- Orders are created with **status `pending`, payment `unpaid`**. The customer pays via Razorpay on the order page.
- A creator can only **accept a paid order**; unpaid orders show "waiting for payment".
- Customers can cancel `pending` orders; creators can cancel `pending` or `accepted` orders. If the order was paid, a full refund is processed first and `payment_status` becomes `refunded`.
- Revisions are capped by the package's `revisions_limit`; each request increments `revisions_used`.
- The state machine lives in `lib/orders.ts` **and** is enforced in Postgres by the `orders_enforce_status_transition` trigger, so direct REST calls cannot skip steps.

### Pricing

- Package prices are entered in whole rupees by creators (₹49 – ₹5,00,000).
- Order amounts are always computed server-side from the database package price — never from client input.
- `platform_fee_inr = round(amount_inr × 15%)`, `creator_share_inr = amount_inr − fee`. Both are validated by database check constraints and the order insert policy.
- `order_number` is generated by the database (`CS-YYMM-#####`).

---

## Security model

- **RLS everywhere.** Every table has RLS enabled in `0001_schema.sql`; policies live in `0003_policies.sql`.
- **Column-level grants.** Signed-in users can update only their own profile fields, own creator profile fields, own services/packages/portfolio, and only workflow columns on orders. `role`, `is_suspended`, `is_featured`, `payment_status`, `razorpay_*`, `paid_at`, review moderation fields, etc. are writable only by the service role (server code) — never from the browser.
- **Server-checked privileged flows.** Payment confirmation (`app/actions/payments.ts`), refunds, admin actions (`app/actions/admin.ts`) and order writes run in server actions that first verify the session, ownership and current state, then use the service-role client only for columns/rows that the authenticated role cannot touch.
- **Admin access** is derived from `profiles.role` (server-side check in `requireAdmin`, also re-checked by the admin layout), with `ADMIN_EMAILS` only as a bootstrap convenience.
- **API isolation for order data.** Orders are read through the `list_orders(p_order_id)` security-definer RPC, which returns rows only where the caller is the customer, the creator, or an admin. File metadata and messages are exposed through security-invoker views that attach display names without opening `profiles`.
- **Storage.** Public buckets (`avatars`, `service-media`, `portfolios`) are readable by anyone and writable only inside the uploader's own `${userId}/…` folder. `order-files` is private: uploads go to the uploader's folder, and downloads use short-lived (5-minute) signed URLs generated only for order participants. MIME types and sizes are validated in the browser, in the upload bucket (`allowed_mime_types`, `file_size_limit`) and again in the server action before a row is recorded (`lib/storage/config.ts`).
- **Auth.** Sessions are refreshed in `proxy.ts` (`lib/supabase/proxy.ts`) with `getUser()`. Auth mutations are server actions; credential errors are generic while actionable errors (unconfirmed email, rate limits) pass through. Post-login redirects are restricted to same-origin paths (`safeNextPath`).
- **Headers.** `next.config.ts` adds nosniff, referrer policy, HSTS, frame options, permissions policy, plus a report-only CSP that allows Supabase and Razorpay origins.

---

## Project structure

```
app/
  (site)/            public pages, auth pages, checkout
  (customer)/dashboard/…
  (creator)/creator/…
  (admin)/admin/…
  actions/           server actions: auth, profile, orders, payments, creator, admin
  api/payments/razorpay/webhook/route.ts
  auth/callback/route.ts
components/          UI primitives (shadcn/ui) + feature components
lib/
  supabase/          browser, server, admin clients + proxy session refresh
  data/              catalog, orders, creator, admin data access
  demo/              bundled demo catalog (used when Supabase is absent)
  storage/           bucket rules, browser upload helper
  validation.ts      Zod schemas shared by forms and server actions
  orders.ts          order state machine + timeline
  razorpay.ts        orders, payments, refunds, signature verification
supabase/
  migrations/        0001 schema → 0004 storage
  seed.sql           categories
  seed-demo.sql      optional demo marketplace data
proxy.ts             Next.js 16 request proxy (session refresh + route guards)
```

## Notes & limitations

- Creator payouts are tracked in the creator studio (85% share per order); actual bank settlement is handled outside the app.
- GST invoicing is not generated; prices are treated as final amounts in INR.
- Services with existing orders cannot be deleted (FK `on delete restrict`); creators and admins can pause or flag them instead.
- The bundled demo catalog uses generated images in `public/images/`. Once real services exist in Supabase, the public pages read from the database instead.
