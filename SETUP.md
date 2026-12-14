# Setup checklist: Supabase, hosting and services

What to configure so the admin dashboard, the community feed (`/blog`), billing and limits all work.
Do the steps in order. Nothing secret goes into git: secrets live in `.env.local` (your computer) and in
your hosting provider's environment settings (the live site).

Status on this computer (14 Dec 2026): admin sign-in is set up; the Supabase **service role key is missing**,
so the dashboard's members, payments, usage and short-link numbers are empty and the community feed
uses a local test file.

---

## 1. Supabase (required)

### 1a. Copy two keys
Supabase dashboard → your project → **Project Settings → API**:

| Setting | Where it goes | Notes |
|---|---|---|
| `service_role` key (secret) | `SUPABASE_SERVICE_ROLE_KEY` | **Secret.** Server only. Never put it in a `NEXT_PUBLIC_` variable or in browser code. |
| JWT secret (under "JWT Settings", legacy secret) | `SUPABASE_JWT_SECRET` | Optional, faster sign-in checks. Skip it if your project only shows the new "JWT signing keys". |

`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are already set.

**Easiest way to save the service_role key:** run `node scripts/set-supabase-key.cjs` and paste the key when asked
(it stays hidden). The script refuses the anon key or a key from another project, tests the key against Supabase,
writes it into `.env.local`, and lists which SQL files from step 1b are still missing.

### 1b. Run the SQL files
Supabase → **SQL Editor** → New query → paste a file's whole contents → **Run**. One file at a time, in this order
(every file is safe to run again):

1. `supabase-schema.sql`: the AI tools table (skip if your tools already show on the site).
2. `supabase-hardening.sql`: stops signed-in visitors from editing the tools table.
3. `supabase-growth.sql`: usage meters, credits, referrals, newsletter, the **payments ledger**.
4. `supabase-short-links.sql`: the URL shortener.
5. `supabase-community.sql`: community posts, likes, comments, profiles, the **admin audit log**, and the
   public `community` storage bucket for post photos (2 MB, images only).

Check afterwards: **Table Editor** lists `growth_payments`, `short_links`, `community_posts`, `admin_audit_log`;
**Storage** lists a bucket named `community`.

All these tables have row-level security on with no policies, so browsers cannot read or write them directly;
only your server (with the service role key) can.

### 1c. Sign-in links
Supabase → **Authentication → URL Configuration**:
- **Site URL**: `https://tomatoai.in` (your live domain).
- **Redirect URLs**: add `https://tomatoai.in/**` and `http://localhost:3000/**`.

This makes password-reset and confirmation emails come back to your site.

---

## 2. Admin sign-in (done locally; repeat on the live site)

Already in `.env.local`: `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `ADMIN_JWT_SECRET`, `ADMIN_KEYWORD_HASH`, `ADMIN_SECRET_PATH`.

- **Change the password:** `node scripts/admin-setup.cjs`, then replace the lines in `.env.local`.
- **Test email and password without the site:** `node scripts/admin-check.cjs`.
- In `.env.local` every `$` in `ADMIN_PASSWORD_HASH` is written `\$`. In the hosting dashboard, paste it **without** the backslashes.
- **Open the panel:** on any page press Ctrl+K, type your keyword, press Enter, then sign in.
- **Optional 2FA:** remove the `#` in front of `ADMIN_TOTP_SECRET` in `.env.local` and add that key to an authenticator app.

---

## 3. Hosting (Vercel or similar): environment variables

Project → **Settings → Environment Variables** (Production). Add everything from `.env` and `.env.local`, plus:

| Variable | Needed for | How to get it |
|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | dashboard data, community, billing, short links | step 1a |
| `SUPABASE_JWT_SECRET` | optional | step 1a |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `ADMIN_JWT_SECRET`, `ADMIN_KEYWORD_HASH`, `ADMIN_SECRET_PATH` | admin panel | copy from `.env.local` (hash without backslashes) |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | rate limits that hold across servers | step 4 |
| `CRON_SECRET` | the daily "trending tools" refresh | any long random string; Vercel sends it to the cron route by itself |
| `NEXT_PUBLIC_SITE_URL` | correct links sent to AI providers | `https://tomatoai.in` |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | paid plans | step 5 |

After adding or changing variables, **redeploy** (they are read when the site starts).

---

## 4. Upstash Redis (recommended, free tier is enough)
1. upstash.com → Create database → Redis, region close to your hosting.
2. Open it → **REST API** → copy `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.

Without it, each server instance keeps its own counters, so AI quotas and sign-in limits are weaker.

---

## 5. Razorpay (only if you sell plans)
Details in `GROWTH.md`. In short:
1. Razorpay dashboard → API Keys → `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`.
2. Settings → Webhooks → add `https://tomatoai.in/api/razorpay/webhook`, choose your own secret, tick
   `payment.authorized`, `payment.captured`, `order.paid`, `refund.processed`. Put that secret in `RAZORPAY_WEBHOOK_SECRET`.
3. Plan prices and daily limits: `src/lib/billing/plans.ts`.

---

## 6. Check it worked
Open the admin panel → **Dashboard**. The "Security and setup" card at the bottom shows a tick for each part
that is configured (service role, billing, durable rate limits, community storage, token verification).
The yellow "service role is not set" notice disappears once step 1 and 3 are done.

## What you can do from the dashboard
- **Members & plans:** search members; suspend or unsuspend; give or end a plan; add credits; reset today's usage.
- **Payments:** every Razorpay payment, filters, CSV export.
- **Usage & quotas:** today's AI use per member and the limits of each plan.
- **Community:** hide, unhide or delete posts; ban or unban members (banning also hides their posts).
- **Short links:** disable, enable or delete links.
- **AI tools catalog, Categories, Live visitors, Database & sync:** as before.
- **Audit log:** every admin sign-in and every change made from the dashboard.
