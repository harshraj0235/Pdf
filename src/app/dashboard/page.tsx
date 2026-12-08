import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { env } from "@/lib/env";
import { formatMoney } from "@/lib/money";
import StatusBadge from "@/components/StatusBadge";

export const metadata = { title: "Dashboard" };

export default async function Overview() {
  const user = await requireUser();
  const since = new Date(Date.now() - 30 * 86400_000);
  const [paid, recent, products] = await Promise.all([
    db.order.groupBy({
      by: ["currency"],
      where: { sellerId: user.id, status: "PAID", paidAt: { gte: since } },
      _sum: { amount: true, platformFee: true },
      _count: true,
    }),
    db.order.findMany({
      where: { sellerId: user.id, status: { not: "PENDING" } },
      include: { product: { select: { title: true } } },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    db.product.aggregate({ where: { sellerId: user.id }, _sum: { views: true }, _count: true }),
  ]);
  const sales = paid.reduce((n, r) => n + r._count, 0);
  const views = products._sum.views ?? 0;
  const payoutsReady = (env.stripeEnabled && user.stripeChargesOn) || (env.razorpayEnabled && !!user.razorpayAccountId);

  return (
    <>
      <h1>Hi, {user.name}</h1>
      {!payoutsReady && (
        <div className="card" style={{ marginBottom: 16, borderColor: "#fde68a", background: "#fffbeb" }}>
          <b>Set up payouts to start taking payments.</b>{" "}
          <Link href="/dashboard/settings">Connect Stripe or Razorpay →</Link>
        </div>
      )}
      <div className="grid stats">
        <div className="card stat"><div className="muted">Sales (30 days)</div><div className="v">{sales}</div></div>
        {paid.length === 0 && <div className="card stat"><div className="muted">Revenue (30 days)</div><div className="v">—</div></div>}
        {paid.map((r) => (
          <div key={r.currency} className="card stat">
            <div className="muted">Net revenue {r.currency.toUpperCase()} (30 days)</div>
            <div className="v">{formatMoney((r._sum.amount ?? 0) - (r._sum.platformFee ?? 0), r.currency)}</div>
          </div>
        ))}
        <div className="card stat"><div className="muted">Product views</div><div className="v">{views}</div></div>
        <div className="card stat"><div className="muted">Conversion</div><div className="v">{views ? ((sales / views) * 100).toFixed(1) + "%" : "—"}</div></div>
      </div>
      <div className="spread" style={{ marginTop: 28 }}>
        <h2 style={{ margin: 0 }}>Recent sales</h2>
        {products._count === 0 && <Link href="/dashboard/products/new" className="btn brand small">Add your first product</Link>}
      </div>
      <div className="card" style={{ marginTop: 12 }}>
        {recent.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>No sales yet. Share your store link: {env.appUrl}/s/{user.handle}</p>
        ) : (
          <table>
            <thead><tr><th>Date</th><th>Product</th><th>Buyer</th><th>Amount</th><th>Status</th></tr></thead>
            <tbody>
              {recent.map((o) => (
                <tr key={o.id}>
                  <td>{o.createdAt.toLocaleDateString()}</td>
                  <td>{o.product.title}</td>
                  <td>{o.buyerEmail}</td>
                  <td>{o.amount ? formatMoney(o.amount, o.currency) : "Free"}</td>
                  <td><StatusBadge status={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
