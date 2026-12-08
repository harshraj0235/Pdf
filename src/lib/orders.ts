import { db } from "./db";
import { generateLicenseKey } from "./license";
import { sendEmail, receiptEmail } from "./email";
import { formatMoney } from "./money";

/**
 * Marks an order as paid exactly once (safe to call from the redirect, the
 * client verification and the webhook at the same time), then delivers it.
 */
export async function fulfilOrder(orderId: string, paymentRef?: string | null) {
  const order = await db.order.findUnique({ where: { id: orderId }, include: { product: true } });
  if (!order) return { ok: false as const, reason: "not_found" };

  const licenseKey = order.product.kind === "LICENSE" ? generateLicenseKey() : null;
  const changed = await db.order.updateMany({
    where: { id: orderId, status: "PENDING" },
    data: { status: "PAID", paidAt: new Date(), paymentRef: paymentRef ?? order.paymentRef, licenseKey },
  });
  if (changed.count === 0) return { ok: true as const, already: true };

  if (order.couponCode) {
    await db.coupon.updateMany({
      where: { sellerId: order.sellerId, code: order.couponCode },
      data: { uses: { increment: 1 } },
    });
  }

  const mail = receiptEmail({
    productTitle: order.product.title,
    amount: order.amount === 0 ? "Free" : formatMoney(order.amount, order.currency),
    accessToken: order.accessToken,
    licenseKey,
  });
  await sendEmail({ to: order.buyerEmail, ...mail }).catch((e) => console.error("[orders] email failed", e));
  return { ok: true as const, already: false };
}

/** Revokes access after a refund or dispute. */
export async function revokeByPaymentRef(paymentRef: string, status: "REFUNDED" | "DISPUTED") {
  return db.order.updateMany({ where: { paymentRef, status: { in: ["PAID", "DISPUTED"] } }, data: { status } });
}

/** Records a webhook id; returns false if it was already processed. */
export async function firstTimeEvent(id: string, provider: string, type: string) {
  try {
    await db.webhookEvent.create({ data: { id: `${provider}:${id}`, provider, type } });
    return true;
  } catch {
    return false;
  }
}
