# Deployment checklist (NGN / free tier)

## Accounts and secrets
- Create a Supabase project on Free and a Cloudflare account.
- Create a Paystack account and activate test mode.
- Keep the Supabase service role and Paystack secret in Cloudflare Worker secrets only.
- `NEXT_PUBLIC_*` values are public by design; do not put secret keys in them.

## Supabase
1. SQL Editor → run `supabase/migrations/001_initial_schema.sql`.
2. SQL Editor → run `supabase/seed.sql`.
3. Configure Auth email confirmation, Site URL and redirect allowlist.
4. Sign up the owner account, then promote it with:
   `update public.profiles set role='admin' where id='AUTH_USER_UUID';`
5. Add actual lesson records and signed-video hosting before selling.

## Cloudflare Workers
1. `npm install`
2. `npx wrangler login`
3. Copy `.dev.vars.example` to `.dev.vars` for local work.
4. `npm run dev` for local browser testing.
5. Set production secrets one by one using `npx wrangler secret put SECRET_NAME`.
6. `npm run cf:build`, then `npm run cf:preview`.
7. Test the preview thoroughly, then `npm run cf:deploy`.

Required production secrets: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `PAYSTACK_SECRET_KEY`, `NEXT_PUBLIC_SITE_URL`, `COURSE_PRICE_MINOR`, `COURSE_CURRENCY`, `REFERRAL_COMMISSION_BPS`, `PAYOUT_MIN_MINOR`, `ADMIN_USER_IDS`.

## Paystack
- Set webhook URL to `https://YOUR-WORKER-DOMAIN/api/paystack/webhook`.
- Test successful, failed, duplicate and mismatched transactions using test keys.
- Switch to live keys only after end-to-end verification.

## Before accepting real payments
- Add real course videos and secure signed playback.
- Implement refund/chargeback webhook handling and commission reversals.
- Complete admin payout review UI and audit trail tests.
- Test referral attribution, self-referrals, concurrent payout requests and rejected-payout allocation release.
- Add email recovery/notifications, legal terms, privacy policy and refund policy.
- Understand Cloudflare and Supabase free-tier limits; free tiers may change or suspend/limit service and are not a high-availability production SLA.
