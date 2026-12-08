export const CURRENCIES = {
  usd: { symbol: "$", label: "USD" },
  eur: { symbol: "€", label: "EUR" },
  gbp: { symbol: "£", label: "GBP" },
  inr: { symbol: "₹", label: "INR" },
} as const;
export type Currency = keyof typeof CURRENCIES;

export function isCurrency(c: string): c is Currency {
  return c in CURRENCIES;
}

/** Minimum charge per gateway rules (smallest unit). */
export function minimumCharge(currency: string) {
  return currency === "inr" ? 100 : 50;
}

export function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency: currency.toUpperCase() }).format(amount / 100);
  } catch {
    return `${(amount / 100).toFixed(2)} ${currency.toUpperCase()}`;
  }
}

/** Parse "12.50" into 1250. Returns null for invalid input. */
export function toMinorUnits(input: string): number | null {
  const s = input.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [whole, frac = ""] = s.split(".");
  return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
}

export function platformFee(amount: number, percent: number) {
  return Math.round((amount * percent) / 100);
}

export function applyCoupon(amount: number, percentOff: number) {
  const p = Math.min(Math.max(percentOff, 0), 100);
  return Math.round(amount * (1 - p / 100));
}
