import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import StatusBadge from "@/components/StatusBadge";

export const metadata = { title: "Sales" };

export default async function Sales({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await requireUser();
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const take = 50;
  const orders = await db.order.findMany({
    where: { sellerId: user.id, status: { not: "PENDING" } },
    include: { product: { select: { title: true } } },
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * take,
    take: take + 1,
  });
  return (
    <>
      <div className="spread">
        <h1>Sales</h1>
        <a className="btn secondary small" href="/api/export/customers">Export customers (CSV)</a>
      </div>
      <div className="card">
        <table>
          <thead><tr><th>Date</th><th>Product</th><th>Buyer</th><th>Amount</th><th>Fee</th><th>Via</th><th>Downloads</th><th>Status</th></tr></thead>
          <tbody>
            {orders.slice(0, take).map((o) => (
              <tr key={o.id}>
                <td>{o.createdAt.toLocaleString()}</td>
                <td>{o.product.title}{o.couponCode && <div className="hint">coupon {o.couponCode}</div>}</td>
                <td>{o.buyerEmail}{o.licenseKey && <div className="hint">{o.licenseKey}</div>}</td>
                <td>{o.amount ? formatMoney(o.amount, o.currency) : "Free"}</td>
                <td>{o.platformFee ? formatMoney(o.platformFee, o.currency) : "—"}</td>
                <td>{o.provider}</td>
                <td>{o.downloadCount}</td>
                <td><StatusBadge status={o.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 && <p className="muted">No sales yet.</p>}
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        {page > 1 && <a href={`?page=${page - 1}`}>← Newer</a>}
        {orders.length > take && <a href={`?page=${page + 1}`}>Older →</a>}
      </div>
      <p className="hint">Refunds are issued from your Stripe or Razorpay dashboard; access is revoked here automatically.</p>
    </>
  );
}
