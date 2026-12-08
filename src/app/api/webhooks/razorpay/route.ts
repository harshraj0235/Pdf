import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hmacValid } from "@/lib/tokens";
import { firstTimeEvent, fulfilOrder, revokeByPaymentRef } from "@/lib/orders";

export async function POST(req: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const sig = req.headers.get("x-razorpay-signature") || "";
  const raw = await req.text();
  if (!secret || !hmacValid(secret, raw, sig)) return NextResponse.json({ error: "Bad signature" }, { status: 400 });

  const event = JSON.parse(raw);
  const eventId = req.headers.get("x-razorpay-event-id") || `${event.event}:${event.created_at}:${event.payload?.payment?.entity?.id}`;
  if (await db.webhookEvent.findUnique({ where: { id: `razorpay:${eventId}` } })) return NextResponse.json({ received: true });

  const payment = event.payload?.payment?.entity;
  switch (event.event) {
    case "payment.captured":
    case "order.paid": {
      const order = payment?.order_id ? await db.order.findUnique({ where: { providerRef: payment.order_id } }) : null;
      if (order) await fulfilOrder(order.id, payment.id);
      break;
    }
    case "refund.processed": {
      const refund = event.payload?.refund?.entity;
      if (refund?.payment_id) await revokeByPaymentRef(refund.payment_id, "REFUNDED");
      break;
    }
    case "payment.dispute.created": {
      const dispute = event.payload?.dispute?.entity;
      if (dispute?.payment_id) await revokeByPaymentRef(dispute.payment_id, "DISPUTED");
      break;
    }
  }
  await firstTimeEvent(eventId, "razorpay", event.event);
  return NextResponse.json({ received: true });
}
