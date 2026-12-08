import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hmacValid } from "@/lib/tokens";
import { fulfilOrder } from "@/lib/orders";
import { env } from "@/lib/env";

// Called by the browser after Razorpay Checkout succeeds. The webhook is the
// source of truth; this just delivers instantly when the signature checks out.
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = b ?? {};
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }
  const ok = hmacValid(process.env.RAZORPAY_KEY_SECRET || "", `${razorpay_order_id}|${razorpay_payment_id}`, razorpay_signature);
  if (!ok) return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  const order = await db.order.findUnique({ where: { providerRef: razorpay_order_id } });
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  await fulfilOrder(order.id, razorpay_payment_id);
  return NextResponse.json({ redirect: `${env.appUrl}/thank-you?order=${order.id}&t=${order.accessToken}` });
}
