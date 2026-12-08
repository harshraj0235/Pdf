import Link from "next/link";
import SiteNav from "@/components/SiteNav";
import { env } from "@/lib/env";

export default function Home() {
  const fee = env.platformFeePercent;
  const features = [
    ["Cards and UPI in one checkout", "Stripe for international cards, Apple Pay and Google Pay; Razorpay for UPI, RuPay and netbanking in India."],
    ["Money goes straight to you", "Payouts are made by Stripe or Razorpay directly to your account. We never hold your balance."],
    ["Instant, reliable delivery", "Buyers get an email and a permanent library page. Lost the email? They enter their address and get the link again."],
    ["Anti-piracy built in", "PDFs are stamped with the buyer's email on every page. Download links expire in minutes and are limited per order."],
    ["Refund and chargeback safe", "When a payment is refunded or disputed, access is revoked automatically."],
    ["Sell anything digital", "PDFs, ebooks, ZIPs, presets, templates, Notion/Figma links, software with license keys, pay-what-you-want."],
    ["Coupons", "Percentage discounts with usage limits and expiry dates."],
    ["Your customers, your data", "Export every buyer to CSV whenever you like."],
  ];
  return (
    <>
      <SiteNav />
      <section className="container hero">
        <h1>Sell digital products.<br />Get paid by cards and UPI.</h1>
        <p>Upload a PDF, template or software, share one link, and get paid worldwide. Delivery, licence keys, anti-piracy and refunds are handled for you.</p>
        <div className="row" style={{ justifyContent: "center" }}>
          <Link href="/signup" className="btn brand">Create your store — free</Link>
          <Link href="#pricing" className="btn secondary">See pricing</Link>
        </div>
      </section>
      <section className="container grid cols-3">
        {features.map(([t, d]) => (
          <div key={t} className="card">
            <h3>{t}</h3>
            <p className="muted" style={{ margin: 0 }}>{d}</p>
          </div>
        ))}
      </section>
      <section id="pricing" className="container" style={{ paddingTop: 56 }}>
        <h2>Simple pricing</h2>
        <div className="card">
          <p className="price" style={{ margin: 0 }}>{fee}% per sale</p>
          <p className="muted">No monthly fee. No fixed per-sale fee. No payout minimum from us. Free products are free. The payment processor&apos;s own fee (Stripe or Razorpay) applies.</p>
          <table>
            <thead><tr><th>On a $10 sale</th><th>Platform fee</th></tr></thead>
            <tbody>
              <tr><td><b>SellKit</b></td><td>${(10 * fee / 100).toFixed(2)}</td></tr>
              <tr><td>Gumroad (direct sale)</td><td>$1.50 (10% + $0.50)</td></tr>
              <tr><td>Lemon Squeezy</td><td>$1.00 (5% + $0.50)</td></tr>
            </tbody>
          </table>
          <p className="hint">Competitor fees are from public 2026 pricing and can change.</p>
        </div>
      </section>
      <footer className="container footer">© {new Date().getFullYear()} SellKit</footer>
    </>
  );
}
