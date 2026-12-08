# Market research: selling digital products (December 2026)

## 1. Competitor landscape

| Platform | Pricing model | Payments | Strengths | Weak spots sellers complain about |
|---|---|---|---|---|
| **Gumroad** | 10% + $0.50 per direct sale, **30%** via Discover marketplace, card processing on top (≈13–20% all-in on small sales) | Stripe / PayPal; merchant of record (handles VAT/GST/sales tax) since 2025 | Brand, simplicity, MoR tax handling, PDF stamping | Payout holds (≥7 days), reported $100 payout minimum, sudden account suspensions, fraud refunds deducted from seller balance; Trustpilot ≈1.4/5 |
| **Lemon Squeezy** (Stripe-owned) | 5% + $0.50 per sale | MoR, global tax | License keys, SaaS/software focus, affiliates | Approval/onboarding friction, product direction uncertain since Stripe acquisition |
| **Payhip** | 5% free plan, 2% Plus, 0% on Pro ($99/mo) | Stripe + PayPal (seller's own accounts) | EU VAT handling, PDF stamping, courses, memberships | Dated UI, fewer local payment methods |
| **Sellfy** | $29–$159/mo subscription, 0% platform fee | Stripe + PayPal | Storefront builder, email marketing, POD | Monthly fee hurts beginners, sales caps per tier |
| **Stan Store** | ~$29–$99/mo | Stripe | "Link-in-bio" mobile storefront, booking | Subscription only, limited customisation, sources disagree on fees |
| **Instamojo** (India) | ≈5–10% + ₹3 per transaction + GST | Own gateway: UPI, cards, netbanking | Indian payment methods, KYC built in | High take rate, limited storefront and delivery features |
| **Topmate / Cosmofeed / SuperProfile** (India) | ≈10% commission (Topmate creators keep 90%) | UPI / cards via their own checkout, T+1 payouts claimed | Bookings + products for Indian creators | Locked to their checkout; weak global (USD/EUR) selling |

Other relevant players: Shopify Digital Downloads app, Podia/Kajabi (courses, higher price), Ko-fi, Patreon (memberships), Etsy (digital downloads with marketplace fees).

## 2. Problems sellers face (what we must solve)

1. **Fees are high and confusing**: 10% + fixed fee + card fees + marketplace fee. Small sales ($5) lose 20%+.
2. **Payouts get held or frozen**: rolling reserves, high payout minimums, opaque suspensions.
3. **Local payment methods missing**: Indian buyers want UPI; global platforms are card/PayPal only. Indian platforms cannot sell well internationally.
4. **Tax compliance** (EU VAT, US sales tax, Indian GST invoices) is hard for individuals.
5. **Piracy / link sharing**: once a PDF is downloaded it spreads; permanent download links get shared.
6. **Chargebacks and "friendly fraud"**: buyer downloads, then disputes. Seller loses money and gets penalised.
7. **Delivery failures**: buyer loses email, link expires, can't re-download → support tickets and refunds.
8. **Products beyond files**: license keys (software), external links (Notion templates, Figma files, course portals), pay-what-you-want, bundles, coupons.
9. **Vendor lock-in**: can't export customers; customers belong to the platform.
10. **No visibility**: weak analytics on views → sales conversion.

## 3. Our positioning

> **One checkout for India and the world.** Sell any digital product with UPI *and* international cards, a low transparent fee, instant delivery that survives lost emails, and built-in protection against link sharing and chargebacks.

- Payments: **Stripe Connect** (cards, Apple/Google Pay, 135+ currencies, money goes straight to the seller's Stripe account) and **Razorpay** (UPI, RuPay, netbanking, wallets in INR, with Route transfers to sellers).
- Fee: **flat platform fee (default 5%, configurable), no fixed per-sale fee, no payout minimum** set by us; payouts are done by Stripe / Razorpay directly to sellers.
- Anti-piracy: per-buyer PDF stamping, expiring signed download links, per-order download limits, instant revocation on refund/chargeback.
- Delivery that doesn't fail: buyer library reachable by email magic link, any time.
- Ownership: sellers export all customers as CSV.

## Sources
- [Gumroad fees 2026 (checkoutpage.com)](https://checkoutpage.com/blog/gumroad-fees)
- [Gumroad pricing breakdown (sellfy.com)](https://sellfy.com/blog/gumroad-pricing/)
- [Gumroad fees explained (dodopayments.com)](https://dodopayments.com/blogs/gumroad-fees-explained)
- [Gumroad review: payouts held (cartmango.com)](https://cartmango.com/gumroad-review/)
- [Gumroad help: chargebacks](https://gumroad.com/help/article/134-how-does-gumroad-handle-chargebacks)
- [Gumroad help: fraudulent purchases](https://gumroad.com/help/article/283-fraudulent-purchases)
- [Gumroad on Trustpilot](https://www.trustpilot.com/review/gumroad.com?page=10)
- [Gumroad vs Payhip vs Lemon Squeezy 2026 (wearefounders.uk)](https://www.wearefounders.uk/best-platforms-for-selling-digital-products-in-2026/)
- [Best platforms to sell digital products: fees compared (creatorflow.so)](https://creatorflow.so/blog/best-platform-sell-digital-products/)
- [Lemon Squeezy alternatives (sellfy.com)](https://sellfy.com/blog/lemon-squeezy-alternatives/)
- [Platform fees index (latuos.com)](https://latuos.com/platform-fees-index/)
- [Gumroad alternatives for Indian creators (superprofile.bio)](https://superprofile.bio/compare/gumroad-alternatives-india)
- [How to sell digital products in India (hostinger.com)](https://www.hostinger.com/in/tutorials/sell-digital-products/)

Note: several sources are competitor or affiliate blogs, and some figures (Gumroad's payout minimum, Stan Store's fees) conflict between sources. Check official pricing pages before quoting numbers publicly.
