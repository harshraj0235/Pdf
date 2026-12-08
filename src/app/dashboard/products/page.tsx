import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { deleteProduct } from "@/app/actions";

export const metadata = { title: "Products" };

export default async function Products() {
  const user = await requireUser();
  const products = await db.product.findMany({
    where: { sellerId: user.id },
    include: { _count: { select: { orders: { where: { status: "PAID" } } } } },
    orderBy: { createdAt: "desc" },
  });
  return (
    <>
      <div className="spread">
        <h1>Products</h1>
        <Link href="/dashboard/products/new" className="btn brand small">New product</Link>
      </div>
      <div className="card">
        {products.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>No products yet.</p>
        ) : (
          <table>
            <thead><tr><th>Product</th><th>Type</th><th>Price</th><th>Sales</th><th>Views</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td><Link href={`/dashboard/products/${p.id}`}>{p.title}</Link><div className="hint">/p/{p.slug}</div></td>
                  <td>{p.kind.toLowerCase()}</td>
                  <td>{p.price ? formatMoney(p.price, p.currency) : "Free"}{p.payWhatYouWant && "+"}</td>
                  <td>{p._count.orders}</td>
                  <td>{p.views}</td>
                  <td>{p.published ? <span className="badge green">live</span> : <span className="badge">draft</span>}</td>
                  <td className="row">
                    {p.published && <Link href={`/p/${p.slug}`}>View</Link>}
                    <form action={deleteProduct}>
                      <input type="hidden" name="id" value={p.id} />
                      <button className="btn small secondary" title={p._count.orders ? "Has sales: it will be unpublished, buyers keep access" : "Delete"}>
                        {p._count.orders ? "Unpublish" : "Delete"}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
