# AI Content Mastery — deployable application

A Next.js 15 + Supabase + Paystack application prepared for Cloudflare Workers using OpenNext. NGN-only checkout.

## Included
- Cinematic responsive marketing homepage
- Supabase email/password sign-up and sign-in with server session refresh middleware
- Referral code capture at sign-up
- Authenticated student dashboard
- Paystack NGN checkout initialization and signed webhook verification
- Immutable payment attempts, idempotent payment finalization and commission ledger database function
- Payout request API with admin approval workflow foundation
- Supabase schema, RLS policies and course seed
- Cloudflare Workers/OpenNext configuration

## Important status
This is an assembled deployment candidate, **not yet a live deployed or fully production-certified service**. The owner must configure provider accounts/secrets, execute migrations, set the first admin, upload real lessons/video, test Paystack in test mode, and complete security and end-to-end tests. The sample course price is ₦7,500 and commission rate 30%; both are provisional defaults.

## Local setup
1. Install Node.js 20+ and npm.
2. Copy `.dev.vars.example` to `.dev.vars` and fill in Supabase and Paystack test credentials.
3. Run `npm install`.
4. In Supabase SQL Editor, run `supabase/migrations/001_initial_schema.sql`, then `supabase/seed.sql`.
5. In Supabase Auth settings, set the site URL and allowed redirect URLs for local and deployed domains.
6. Run `npm run dev`.

## Cloudflare deployment
1. Create a Cloudflare account and authenticate: `npx wrangler login`.
2. Add production secrets using `npx wrangler secret put NAME` for `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `PAYSTACK_SECRET_KEY`, `NEXT_PUBLIC_SITE_URL`, `COURSE_PRICE_MINOR`, `COURSE_CURRENCY`, `REFERRAL_COMMISSION_BPS`, `PAYOUT_MIN_MINOR`, and `ADMIN_USER_IDS`.
3. Install packages: `npm install`.
4. Build: `npm run cf:build`.
5. Preview: `npm run cf:preview`.
6. Deploy: `npm run cf:deploy`.
7. In Paystack dashboard, set webhook URL to `https://YOUR-WORKER-DOMAIN/api/paystack/webhook`.
8. Add deployed domain to Supabase Auth redirect allowlist.

## First admin
After the first user signs up, copy their Auth user UUID from Supabase. In SQL Editor:
`update public.profiles set role='admin' where id='YOUR-USER-UUID';`
Never expose the Supabase service role key in browser code.

## Required launch checklist
- [ ] Replace demo curriculum with actual course modules and lessons.
- [ ] Confirm the final NGN price, referral rate, refund policy and payout minimum.
- [ ] Configure Paystack live keys only after successful test-mode payment/webhook tests.
- [ ] Add admin payout review/approval UI and audit logging before issuing payouts.
- [ ] Add signed video playback (Mux/Cloudflare Stream or equivalent); current dashboard lists lessons only.
- [ ] Add email notifications and account recovery.
- [ ] Test duplicate webhooks, invalid signatures, amount mismatch, self-referral, refund/chargeback reversal, payout concurrency and access control.
- [ ] Configure custom domain, monitoring and backup/export process.

## Known limitations to address before real-money launch
- Payout request RPC currently reserves the approved commission pool conservatively; implement exact partial reservation/allocation per payout and admin settlement/rejection release workflow before enabling payouts.
- Admin payout API is read-only; add audited approve/reject/mark-paid actions and UI.
- Refund/chargeback webhook reversal is not implemented yet.
- Course lesson player and signed video URL service are not implemented.
- Automated email confirmation and password reset UX need configuration.
- Cloudflare OpenNext compatibility and production build must be validated with your Cloudflare account/runtime version.
