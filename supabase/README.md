# Densan Farm — Supabase Setup Guide

Follow these steps when connecting your live Supabase project (free tier). Until `.env.local` is created, the app automatically runs with local mock/seed data so you can preview and test every screen safely.

## 1. Create a Free Supabase Project
1. Sign in at [supabase.com](https://supabase.com) and create a new project.
2. Disable public signups so strangers cannot register admin accounts:
   - Go to **Authentication → Sign In / Providers → Email** (or **Authentication → Settings**).
   - Turn **OFF** *Allow new users to sign up*.

## 2. Create the 2 Owner Accounts
1. Go to **Authentication → Users → Add user → Create new user**.
2. Add the email and password for each of the 2 farm owners.
   - Note: `supabase/schema.sql` includes a trigger (`handle_new_user`) that automatically creates a matching `public.profiles` row with `roles = ['admin']` and `is_active = true`.
   - If you run `schema.sql` *after* creating the users, also insert their rows in `public.profiles` or re-check the **profiles** table in Table Editor.

## 3. Run the SQL Schema & Seed Scripts
1. Open **SQL Editor** in your Supabase Dashboard.
2. Paste and run the entire contents of `supabase/schema.sql`.
3. Verify in **Table Editor** that all 5 tables (`profiles`, `products`, `inquiries`, `stock_logs`, `farm_settings`) show **RLS enabled** and that the `product-photos` bucket exists under **Storage**.
4. Optionally paste and run `supabase/seed.sql` to load sample livestock, meat cuts, and default farm settings.

## 4. Configure `.env.local` (Never Commit Secrets)
1. Copy `.env.example` to `.env.local` at the project root:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-public-anon-key
   ```
2. Find both values in **Project Settings → API** inside Supabase.
3. **Never** put the `service_role` key anywhere in frontend code or `.env.local`.
4. Confirm `.env.local` is ignored by git (already listed in `.gitignore`).


## 5. Security, Anti-Spam & DDoS Protections Included (\$0/month)
- **Cloudflare Pages Edge CDN:** Recommended host for free, unmetered L3/L4/L7 DDoS mitigation (`public/_redirects` handles SPA routing and `public/_headers` sets clickjacking/MIME/referrer headers; `vercel.json` mirrors the same for Vercel).
- **Plain-English Inquiry Guardrails (`schema.sql`):**
  - `CHECK` constraints cap `buyer_name` (2–120 chars), `contact_info` (4–80 chars), `delivery_address` (<= 300 chars), `message` (<= 1,000 chars), and `requested_qty` (<= 10,000).
  - `check_inquiry_rate_limit` trigger **allows** normal buyers up to 3 inquiries per 5 minutes per contact (and up to 30 inquiries per 10 minutes globally) and **blocks** automated REST API floods even if someone bypasses the frontend.
- **Frontend & Service Guardrails (`inquiryService.ts`):**
  - Hidden `website_hp` honeypot silently drops bot submissions.
  - 15-second cooldown + max 5 inquiries per 10 minutes per browser.
  - Anonymous inserts do not chain `.select("*")`, keeping buyer PII strictly unreadable to `anon`.
- **Optional Future Upgrade (v2):** If automated spam ever escalates on a high-traffic link, add a free **Cloudflare Turnstile** widget verified inside a Supabase Edge Function.
