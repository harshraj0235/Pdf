# Product & build plan

## Phase 1: MVP (this repository) ✅
| Area | What is built |
|---|---|
| Accounts | Seller sign-up/login (bcrypt + signed JWT session cookie) |
| Store | Public store page `/s/{handle}`, product pages `/p/{slug}` |
| Products | File downloads (PDF, ZIP, anything), external links (Notion/Figma/course), license keys; fixed price or pay-what-you-want; draft/published |
| Payments | Stripe Checkout with **Connect** (destination charge + application fee) and **Razorpay** (UPI/INR, signature-verified, Route transfer to seller). Dev "test" provider when no keys are set |
| Fulfilment | Idempotent order fulfilment from webhooks; email receipt with library link |
| Delivery | Buyer library by magic link; signed, expiring download URLs; per-order download limit; **PDF stamping** with buyer email + order id on every page |
| Protection | Access revoked automatically on refund or dispute; rate limiting on auth/checkout/lookup; webhooks verified by signature |
| Growth | Coupons (% off), sales + revenue dashboard, customer CSV export |
| Storage | Local disk (dev) or any S3-compatible bucket: AWS S3, Cloudflare R2 (prod) |
| Ops | Dockerfile, `.env.example`, health check, unit tests |

## Phase 2: next 4–6 weeks
1. Merchant-of-record option for EU VAT / US sales tax (Stripe Tax first, then partner MoR such as Paddle for sellers who want zero tax work).
2. GST-compliant tax invoices for Indian sellers (GSTIN capture, invoice numbering).
3. Bundles, upsells at checkout, abandoned-checkout emails.
4. Affiliate program (per-product commission, tracked links).
5. Subscriptions / memberships (Stripe Billing, Razorpay Subscriptions).
6. Analytics: page views → checkout → purchase funnel.

## Phase 3: scale
- Discover marketplace (opt-in, lower commission than Gumroad's 30%).
- Video streaming for courses (Mux / Cloudflare Stream) without downloadable files.
- Custom domains per store, team members, public API and Zapier.
- Fraud scoring (Stripe Radar rules, velocity checks per email/IP).

## Go-to-production checklist
1. Create Postgres (Neon / Supabase / RDS); set `DATABASE_URL`; switch `provider` to `postgresql` in `prisma/schema.prisma`; run `npx prisma migrate deploy` (or `db push`).
2. Create an S3/R2 bucket; set `STORAGE_DRIVER=s3` and the `S3_*` vars.
3. Stripe: enable Connect (Express), set `STRIPE_SECRET_KEY`, add webhook `https://YOUR_DOMAIN/api/webhooks/stripe` for `checkout.session.completed`, `charge.refunded`, `charge.dispute.created`, then set `STRIPE_WEBHOOK_SECRET`.
4. Razorpay: set `RAZORPAY_KEY_ID/SECRET`, enable Route, add webhook `https://YOUR_DOMAIN/api/webhooks/razorpay` for `payment.captured`, `refund.processed`, `payment.dispute.created`; set `RAZORPAY_WEBHOOK_SECRET`.
5. Email: set `RESEND_API_KEY` and `EMAIL_FROM` (a domain you have verified).
6. Set a long random `AUTH_SECRET`, `APP_URL`, `PLATFORM_FEE_PERCENT`; set `ALLOW_TEST_PAYMENTS=false`.
7. Deploy (Vercel, Railway, Fly, or the Dockerfile), and check `/api/health`.
8. Legal pages: terms, privacy, refund policy; prohibited-products list per Stripe/Razorpay rules.
