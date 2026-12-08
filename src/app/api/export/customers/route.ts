import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";

const cell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // block CSV formula injection
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET() {
  const user = await currentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const orders = await db.order.findMany({
    where: { sellerId: user.id, status: { in: ["PAID", "REFUNDED", "DISPUTED"] } },
    include: { product: { select: { title: true } } },
    orderBy: { createdAt: "desc" },
  });
  const rows = [["date", "email", "name", "product", "amount", "currency", "status", "coupon", "order_id"]];
  for (const o of orders) {
    rows.push([
      (o.paidAt ?? o.createdAt).toISOString(), o.buyerEmail, o.buyerName ?? "", o.product.title,
      (o.amount / 100).toFixed(2), o.currency.toUpperCase(), o.status, o.couponCode ?? "", o.id,
    ]);
  }
  return new Response(rows.map((r) => r.map(cell).join(",")).join("\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="customers.csv"' },
  });
}
