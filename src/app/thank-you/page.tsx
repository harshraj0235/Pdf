import Link from "next/link";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { stripe } from "@/lib/payments";
import { fulfilOrder } from "@/lib/orders";
import SiteNav from "@/components/SiteNav";

export const metadata = { title: "Thank you" };

export default async function ThankYou({ searchParams }: { searchParams: Promise<{ order?: string; t?: string; session_id?: string }> }) {
  const sp = await searchParams;
  let order = sp.order ? await db.order.findUnique({ where: { id: sp.order }, include: { product: true } }) : null;
  if (!order || order.accessToken !== sp.t) order = null;

  // If the webhook hasn't arrived yet, confirm with Stripe directly.
  if (order && order.status === "PENDING" && order.provider === "stripe" && sp.session_id && env.stripeEnabled && sp.session_id === order.providerRef) {
    const s = await stripe().checkout.sessions.retrieve(sp.session_id);
    if (s.payment_status === "paid") {
      await fulfilOrder(order.id, typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id);
      order = await db.order.findUnique({ where: { id: order.id }, include: { product: true } });
    }
  }

  return (
    <>
      <SiteNav />
      <div className="narrow" style={{ maxWidth: 560 }}>
        {!order ? (
          <div className="card"><h1>Order not found</h1><p>Check your email for the receipt, or <Link href="/library">find your purchases</Link>.</p></div>
        ) : order.status === "PAID" ? (
          <div className="card">
            <h1>🎉 Thank you!</h1>
            <p>You bought <b>{order.product.title}</b>. We&apos;ve emailed a receipt to {order.buyerEmail}.</p>
            <Link className="btn brand" href={`/library/${order.accessToken}`}>Access your purchase</Link>
          </div>
        ) : order.status === "PENDING" ? (
          <div className="card">
            <h1>Payment processing…</h1>
            <p>Your payment is being confirmed. This usually takes a few seconds; you&apos;ll also get an email when it&apos;s ready.</p>
            <a className="btn secondary" href="">Refresh</a>
          </div>
        ) : (
          <div className="card"><h1>Payment not completed</h1><p>This order is {order.status.toLowerCase()}. You have not been charged for a failed payment.</p></div>
        )}
      </div>
    </>
  );
}
