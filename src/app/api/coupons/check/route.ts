import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { findValidCoupon } from "@/lib/coupons";
import { clientIp, rateLimit } from "@/lib/ratelimit";

export async function GET(req: Request) {
  if (!rateLimit(`coupon:${clientIp(req.headers)}`, 30, 10 * 60_000)) return NextResponse.json({ valid: false }, { status: 429 });
  const url = new URL(req.url);
  const product = await db.product.findFirst({ where: { id: url.searchParams.get("productId") || "", published: true } });
  if (!product) return NextResponse.json({ valid: false });
  const c = await findValidCoupon(product.sellerId, url.searchParams.get("code") || "");
  return NextResponse.json(c ? { valid: true, percentOff: c.percentOff, code: c.code } : { valid: false });
}
