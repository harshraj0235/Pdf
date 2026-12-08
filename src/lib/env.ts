function num(v: string | undefined, d: number) {
  const n = Number(v);
  return Number.isFinite(n) && v !== undefined && v !== "" ? n : d;
}

export const env = {
  get appUrl() {
    const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
    return (process.env.APP_URL || (vercel ? `https://${vercel}` : "http://localhost:3000")).replace(/\/$/, "");
  },
  get authSecret() {
    const s = process.env.AUTH_SECRET || "";
    if (s.length < 32) {
      if (process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET must be at least 32 characters");
      return "dev-only-insecure-secret-please-change-me-0000";
    }
    return s;
  },
  get platformFeePercent() {
    return Math.min(Math.max(num(process.env.PLATFORM_FEE_PERCENT, 5), 0), 50);
  },
  get allowTestPayments() {
    return process.env.ALLOW_TEST_PAYMENTS === "true";
  },
  get stripeEnabled() {
    return !!process.env.STRIPE_SECRET_KEY;
  },
  get razorpayEnabled() {
    return !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
  },
  get downloadLimit() {
    return num(process.env.DOWNLOAD_LIMIT, 10);
  },
  get downloadTtl() {
    return num(process.env.DOWNLOAD_LINK_TTL_SECONDS, 600);
  },
};
