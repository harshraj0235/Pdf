"use client";
import { useState } from "react";

type Method = "stripe" | "razorpay" | "test";
const LABEL: Record<Method, string> = { stripe: "Card / Apple Pay / Google Pay", razorpay: "UPI / RuPay / Netbanking", test: "Test payment (dev)" };

declare global {
  interface Window { Razorpay?: new (opts: Record<string, unknown>) => { open(): void; on(ev: string, cb: (r: unknown) => void): void } }
}

function loadRazorpay() {
  return new Promise<void>((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Could not load UPI checkout"));
    document.body.appendChild(s);
  });
}

export default function BuyBox(props: {
  productId: string; currency: string; price: number; payWhatYouWant: boolean; minPrice: number; methods: Method[];
}) {
  const free = props.price === 0 && !props.payWhatYouWant;
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState((props.price / 100).toFixed(2));
  const [coupon, setCoupon] = useState("");
  const [couponPct, setCouponPct] = useState<number | null>(null);
  const [method, setMethod] = useState<Method | undefined>(props.methods[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const offered = Math.round(Number(amount) * 100);
  const base = props.payWhatYouWant ? offered : props.price;
  const total = couponPct ? Math.round(base * (1 - couponPct / 100)) : base;
  const fmt = (n: number) => new Intl.NumberFormat("en", { style: "currency", currency: props.currency.toUpperCase() }).format(n / 100);

  async function applyCoupon() {
    setError("");
    const r = await fetch(`/api/coupons/check?productId=${props.productId}&code=${encodeURIComponent(coupon)}`);
    const j = await r.json();
    if (j.valid) setCouponPct(j.percentOff);
    else { setCouponPct(null); setError("That coupon isn't valid"); }
  }

  async function buy(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!free && total > 0 && !method) return setError("Payments aren't available for this product yet.");
    setBusy(true);
    try {
      const r = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: props.productId, email, name: name || undefined, provider: method ?? "test",
          amount: props.payWhatYouWant ? offered : undefined, coupon: couponPct ? coupon : undefined,
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Something went wrong");
      if (j.redirect) { window.location.href = j.redirect; return; }
      if (j.razorpay) {
        await loadRazorpay();
        const rz = j.razorpay;
        const checkout = new window.Razorpay!({
          key: rz.key, order_id: rz.orderId, amount: rz.amount, currency: rz.currency, name: rz.name, description: rz.description,
          prefill: { email: rz.email, name },
          handler: async (resp: Record<string, string>) => {
            const v = await fetch("/api/checkout/razorpay-verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(resp) });
            const vj = await v.json();
            if (vj.redirect) window.location.href = vj.redirect;
            else { setError(vj.error || "Payment verification failed. If you were charged, check your email shortly."); setBusy(false); }
          },
          modal: { ondismiss: () => setBusy(false) },
        });
        checkout.open();
        return;
      }
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  }

  return (
    <form onSubmit={buy}>
      {error && <div className="error">{error}</div>}
      {props.payWhatYouWant && (
        <>
          <label htmlFor="amt">Name a fair price (min {fmt(props.minPrice)})</label>
          <input id="amt" type="number" step="0.01" min={props.minPrice / 100} value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </>
      )}
      <label htmlFor="email">Email (we send your purchase here)</label>
      <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
      <label htmlFor="bname">Name (optional)</label>
      <input id="bname" type="text" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
      {!free && (
        <>
          <label htmlFor="coupon">Coupon</label>
          <div className="row">
            <input id="coupon" type="text" value={coupon} onChange={(e) => { setCoupon(e.target.value); setCouponPct(null); }} style={{ flex: 1 }} />
            <button type="button" className="btn secondary small" onClick={applyCoupon} disabled={!coupon}>Apply</button>
          </div>
          {couponPct && <div className="success">{couponPct}% off applied</div>}
          {total > 0 && props.methods.length > 1 && (
            <>
              <label>Pay with</label>
              <div className="grid">
                {props.methods.map((m) => (
                  <label key={m} className="check" style={{ margin: 0 }}>
                    <input type="radio" name="method" checked={method === m} onChange={() => setMethod(m)} /> {LABEL[m]}
                  </label>
                ))}
              </div>
            </>
          )}
        </>
      )}
      <button className="btn brand block" style={{ marginTop: 16 }} disabled={busy}>
        {busy ? "Processing…" : total > 0 ? `Pay ${fmt(total)}` : "Get it free"}
      </button>
      {!free && total > 0 && props.methods.length === 0 && <p className="hint">The seller hasn&apos;t enabled payments yet.</p>}
    </form>
  );
}
