import { db } from "./db";

export async function findValidCoupon(sellerId: string, rawCode: string) {
  const code = rawCode.trim().toUpperCase();
  if (!code) return null;
  const c = await db.coupon.findUnique({ where: { sellerId_code: { sellerId, code } } });
  if (!c || !c.active) return null;
  if (c.expiresAt && c.expiresAt < new Date()) return null;
  if (c.maxUses !== null && c.uses >= c.maxUses) return null;
  return c;
}
