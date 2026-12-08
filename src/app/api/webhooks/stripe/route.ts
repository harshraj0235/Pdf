import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { db } from "@/lib/db";
import { stripe } from "@/lib/payments";
import { firstTimeEvent, fulfilOrder, revokeByPaymentRef } from "@/lib/orders";

export async function POST(req: Request) {
  const sig = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!sig || !secret) return NextResponse.json({ error: "Not configured" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await req.text(), sig, secret);
  } catch {
    return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  }
  if (await db.webhookEvent.findUnique({ where: { id: `stripe:${event.id}` } })) return NextResponse.json({ received: true });

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const s = event.data.object as Stripe.Checkout.Session;
      if (s.payment_status === "paid" && s.metadata?.orderId) {
        await fulfilOrder(s.metadata.orderId, typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id);
      }
      break;
    }
    case "charge.refunded": {
      const c = event.data.object as Stripe.Charge;
      if (c.refunded && typeof c.payment_intent === "string") await revokeByPaymentRef(c.payment_intent, "REFUNDED");
      break;
    }
    case "charge.dispute.created": {
      const d = event.data.object as Stripe.Dispute;
      if (typeof d.payment_intent === "string") await revokeByPaymentRef(d.payment_intent, "DISPUTED");
      break;
    }
    case "account.updated": {
      const a = event.data.object as Stripe.Account;
      await db.user.updateMany({ where: { stripeAccountId: a.id }, data: { stripeChargesOn: !!a.charges_enabled } });
      break;
    }
  }
  await firstTimeEvent(event.id, "stripe", event.type);
  return NextResponse.json({ received: true });
}
