import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { computePrice } from "@/lib/pricing";
import { randomToken } from "@/lib/tokens";
import { fulfilOrder } from "@/lib/orders";
import { razorpay, stripe } from "@/lib/payments";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { findValidCoupon } from "@/lib/coupons";

const schema = z.object({
  productId: z.string().min(1),
  email: z.string().trim().toLowerCase().email(),
  name: z.string().trim().max(100).optional(),
  provider: z.enum(["stripe", "razorpay", "test"]),
  amount: z.number().int().nonnegative().optional(),
  coupon: z.string().trim().max(30).optional(),
});

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  if (!rateLimit(`checkout:${clientIp(req.headers)}`, 30, 10 * 60_000)) return fail("Too many requests", 429);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const input = parsed.data;

  const product = await db.product.findFirst({ where: { id: input.productId, published: true }, include: { seller: true } });
  if (!product) return fail("Product not found", 404);

  const coupon = input.coupon ? await findValidCoupon(product.sellerId, input.coupon) : null;
  if (input.coupon && !coupon) return fail("Coupon is invalid or expired");

  const price = computePrice({
    price: product.price,
    currency: product.currency,
    payWhatYouWant: product.payWhatYouWant,
    minPrice: product.minPrice,
    offered: input.amount,
    couponPercent: coupon?.percentOff,
    feePercent: env.platformFeePercent,
  });
  if (!price.ok) return fail(price.error);

  const provider = price.free ? "free" : input.provider;
  if (provider === "test" && !env.allowTestPayments) return fail("Test payments are disabled");
  if (provider === "razorpay" && product.currency !== "inr") return fail("UPI / Razorpay is available for INR products only");

  const order = await db.order.create({
    data: {
      productId: product.id,
      sellerId: product.sellerId,
      buyerEmail: input.email,
      buyerName: input.name || null,
      amount: price.amount,
      currency: product.currency,
      platformFee: price.fee,
      couponCode: coupon?.code ?? null,
      provider,
      accessToken: randomToken(),
    },
  });
  const thankYou = `${env.appUrl}/thank-you?order=${order.id}&t=${order.accessToken}`;

  try {
    if (provider === "free" || provider === "test") {
      await fulfilOrder(order.id, provider === "test" ? `test_${order.id}` : null);
      return NextResponse.json({ redirect: thankYou });
    }

    if (provider === "stripe") {
      if (!env.stripeEnabled) return fail("Card payments are not configured");
      const s = product.seller;
      if (!s.stripeAccountId || !s.stripeChargesOn) return fail("This seller hasn't finished setting up card payouts yet");
      const session = await stripe().checkout.sessions.create({
        mode: "payment",
        customer_email: input.email,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: product.currency,
              unit_amount: price.amount,
              product_data: { name: product.title.slice(0, 250) },
            },
          },
        ],
        payment_intent_data: {
          application_fee_amount: price.fee,
          transfer_data: { destination: s.stripeAccountId },
          metadata: { orderId: order.id },
        },
        metadata: { orderId: order.id },
        success_url: `${thankYou}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${env.appUrl}/p/${product.slug}`,
      });
      await db.order.update({ where: { id: order.id }, data: { providerRef: session.id } });
      return NextResponse.json({ redirect: session.url });
    }

    // razorpay
    if (!env.razorpayEnabled) return fail("UPI payments are not configured");
    const s = product.seller;
    if (!s.razorpayAccountId) return fail("This seller hasn't finished setting up UPI payouts yet");
    const rzpOrder = await razorpay().orders.create({
      amount: price.amount,
      currency: "INR",
      receipt: order.id,
      notes: { orderId: order.id },
      transfers: [{ account: s.razorpayAccountId, amount: price.amount - price.fee, currency: "INR", on_hold: 0 }],
    } as any);
    await db.order.update({ where: { id: order.id }, data: { providerRef: rzpOrder.id } });
    return NextResponse.json({
      razorpay: {
        key: process.env.RAZORPAY_KEY_ID,
        orderId: rzpOrder.id,
        amount: price.amount,
        currency: "INR",
        name: s.name,
        description: product.title,
        email: input.email,
        localOrderId: order.id,
      },
    });
  } catch (e) {
    console.error("[checkout] provider error", e);
    await db.order.update({ where: { id: order.id }, data: { status: "FAILED" } });
    return fail("Payment provider error. Please try again.", 502);
  }
}
