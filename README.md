# SellKit: sell digital products with cards and UPI

A self-hostable SaaS where creators sell PDFs, ebooks, templates, software and access links, and get paid through **Stripe** (cards, Apple Pay, Google Pay, worldwide) and **Razorpay** (UPI, RuPay, netbanking in India).

- 📊 Market research and competitor analysis: [`docs/RESEARCH.md`](docs/RESEARCH.md)
- 🗺️ Product plan, roadmap and go-live checklist: [`docs/PLAN.md`](docs/PLAN.md)

## What sellers get
- Store page `/s/{handle}` and product pages `/p/{slug}`
- Products: files (any type, up to 500 MB), access links (Notion, Figma, courses), software license keys
- Fixed price, free, or pay-what-you-want; coupons with limits and expiry
- Payments go **directly** to the seller (Stripe Connect destination charges, Razorpay Route transfers); the platform keeps a configurable fee
- Dashboard: sales, net revenue, views, conversion, CSV customer export

## What buyers get
- Instant email receipt and a private library page
- Lost the email? `/library` emails all links again
- Expiring download links; PDFs stamped with buyer email and order id

## Protection
- Webhooks verified by signature and handled idempotently
- Refund or chargeback → access revoked automatically
- Per-order download limits, rate limiting, CSV-injection-safe export, bcrypt passwords, httpOnly session cookies

## Run locally
```bash
npm install
```
```bash
cp .env.example .env
```
```bash
npx prisma db push
```
```bash
npm run dev
```
Open http://localhost:3000, create a store, add a product, and buy it with **Test payment** (`ALLOW_TEST_PAYMENTS=true`). Emails print to the server log until `RESEND_API_KEY` is set.

## Tests
```bash
npm test
```

## Deploy to Vercel
1. Import the repo in Vercel (framework: Next.js, defaults are fine).
2. In the project's **Storage** tab, create and connect a **Neon Postgres** database (sets `DATABASE_URL`) and a **private Blob store** (sets `BLOB_READ_WRITE_TOKEN`).
3. Set `AUTH_SECRET` (`openssl rand -base64 48`), and your Stripe / Razorpay / Resend keys. Leave `ALLOW_TEST_PAYMENTS` unset (or `false`) in production.
4. Deploy. The build picks Postgres automatically and syncs the schema; files upload straight from the browser to Blob and are downloaded through expiring signed links.

## Deploy anywhere else
Use the `Dockerfile` with Postgres and any S3-compatible bucket (`STORAGE_DRIVER=s3`). See the go-live checklist in [`docs/PLAN.md`](docs/PLAN.md).

## Stack
Next.js 15 (App Router, server actions) · Prisma 6 · Stripe 18 · Razorpay · pdf-lib · S3-compatible storage · Vitest
