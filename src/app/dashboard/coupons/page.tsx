import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { toggleCoupon } from "@/app/actions";
import CouponForm from "@/components/CouponForm";

export const metadata = { title: "Coupons" };

export default async function Coupons() {
  const user = await requireUser();
  const coupons = await db.coupon.findMany({ where: { sellerId: user.id }, orderBy: { createdAt: "desc" } });
  return (
    <>
      <h1>Coupons</h1>
      <p className="muted">Coupons work on all your products.</p>
      <CouponForm />
      <div className="card" style={{ marginTop: 16 }}>
        <table>
          <thead><tr><th>Code</th><th>Discount</th><th>Used</th><th>Expires</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {coupons.map((c) => (
              <tr key={c.id}>
                <td><b>{c.code}</b></td>
                <td>{c.percentOff}%</td>
                <td>{c.uses}{c.maxUses ? ` / ${c.maxUses}` : ""}</td>
                <td>{c.expiresAt ? c.expiresAt.toISOString().slice(0, 10) : "—"}</td>
                <td>{c.active ? <span className="badge green">active</span> : <span className="badge">off</span>}</td>
                <td>
                  <form action={toggleCoupon}><input type="hidden" name="id" value={c.id} /><button className="btn small secondary">{c.active ? "Disable" : "Enable"}</button></form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {coupons.length === 0 && <p className="muted">No coupons yet.</p>}
      </div>
    </>
  );
}
