import { applyCoupon, minimumCharge, platformFee } from "./money";

export type PriceInput = {
  price: number;
  currency: string;
  payWhatYouWant: boolean;
  minPrice: number;
  offered?: number | null; // buyer-entered amount for PWYW (minor units)
  couponPercent?: number | null;
  feePercent: number;
};

export type PriceResult =
  | { ok: true; amount: number; fee: number; free: boolean }
  | { ok: false; error: string };

export function computePrice(i: PriceInput): PriceResult {
  let base = i.price;
  if (i.payWhatYouWant) {
    const offered = i.offered ?? i.price;
    if (!Number.isInteger(offered) || offered < 0) return { ok: false, error: "Invalid amount" };
    if (offered < i.minPrice) return { ok: false, error: "Amount is below the minimum price" };
    if (offered > 100_000_000) return { ok: false, error: "Amount is too large" };
    base = offered;
  }
  const amount = i.couponPercent ? applyCoupon(base, i.couponPercent) : base;
  if (amount === 0) return { ok: true, amount: 0, fee: 0, free: true };
  if (amount < minimumCharge(i.currency)) return { ok: false, error: "Amount is below the minimum charge for this currency" };
  return { ok: true, amount, fee: platformFee(amount, i.feePercent), free: false };
}
