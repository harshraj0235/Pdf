import { describe, it, expect } from "vitest";
import { createHmac } from "node:crypto";
import { PDFDocument } from "pdf-lib";
import { toMinorUnits, applyCoupon, platformFee, formatMoney } from "@/lib/money";
import { computePrice } from "@/lib/pricing";
import { generateLicenseKey, isLicenseKeyFormat } from "@/lib/license";
import { hmacValid, signJwt, verifyJwt } from "@/lib/tokens";
import { stampPdf } from "@/lib/pdf";
import { slugify, HANDLE_RE } from "@/lib/slug";

describe("money", () => {
  it("parses prices to minor units", () => {
    expect(toMinorUnits("9")).toBe(900);
    expect(toMinorUnits("9.5")).toBe(950);
    expect(toMinorUnits("9.99")).toBe(999);
    expect(toMinorUnits("0")).toBe(0);
    expect(toMinorUnits("-1")).toBeNull();
    expect(toMinorUnits("1.999")).toBeNull();
    expect(toMinorUnits("abc")).toBeNull();
  });
  it("applies coupons and fees", () => {
    expect(applyCoupon(1000, 20)).toBe(800);
    expect(applyCoupon(1000, 150)).toBe(0);
    expect(platformFee(999, 5)).toBe(50);
    expect(formatMoney(1999, "inr")).toContain("19.99");
  });
});

describe("pricing", () => {
  const base = { price: 1000, currency: "usd", payWhatYouWant: false, minPrice: 0, feePercent: 5 };
  it("charges fixed price with fee", () => {
    expect(computePrice(base)).toEqual({ ok: true, amount: 1000, fee: 50, free: false });
  });
  it("ignores buyer amount on fixed-price products", () => {
    expect(computePrice({ ...base, offered: 1 })).toMatchObject({ amount: 1000 });
  });
  it("enforces pay-what-you-want minimum", () => {
    const p = { ...base, payWhatYouWant: true, minPrice: 500 };
    expect(computePrice({ ...p, offered: 400 }).ok).toBe(false);
    expect(computePrice({ ...p, offered: 2500 })).toMatchObject({ ok: true, amount: 2500 });
  });
  it("treats 100% coupons and zero prices as free", () => {
    expect(computePrice({ ...base, couponPercent: 100 })).toMatchObject({ ok: true, free: true, amount: 0 });
    expect(computePrice({ ...base, price: 0 })).toMatchObject({ free: true });
  });
  it("rejects amounts below gateway minimum", () => {
    expect(computePrice({ ...base, couponPercent: 97 }).ok).toBe(false);
    expect(computePrice({ ...base, currency: "inr", price: 99 }).ok).toBe(false);
  });
});

describe("license keys", () => {
  it("are well formed and unique", () => {
    const keys = new Set(Array.from({ length: 500 }, () => generateLicenseKey()));
    expect(keys.size).toBe(500);
    for (const k of keys) expect(isLicenseKeyFormat(k)).toBe(true);
  });
});

describe("tokens", () => {
  it("verifies razorpay-style hmac signatures", () => {
    const sig = createHmac("sha256", "secret").update("order_1|pay_1").digest("hex");
    expect(hmacValid("secret", "order_1|pay_1", sig)).toBe(true);
    expect(hmacValid("secret", "order_1|pay_2", sig)).toBe(false);
    expect(hmacValid("secret", "order_1|pay_1", "")).toBe(false);
  });
  it("signs and verifies JWTs, rejecting tampering", async () => {
    const t = await signJwt({ oid: "o1", typ: "dl" }, 60);
    expect(await verifyJwt(t)).toMatchObject({ oid: "o1", typ: "dl" });
    expect(await verifyJwt(t.slice(0, -2) + "xx")).toBeNull();
  });
  it("rejects expired JWTs", async () => {
    const t = await signJwt({ oid: "o1" }, -10);
    expect(await verifyJwt(t)).toBeNull();
  });
});

describe("pdf stamping", () => {
  it("stamps every page and keeps the page count", async () => {
    const doc = await PDFDocument.create();
    doc.addPage(); doc.addPage();
    const out = await stampPdf(await doc.save(), "Licensed to a@b.com - Order 1");
    const back = await PDFDocument.load(out);
    expect(back.getPageCount()).toBe(2);
    expect(back.getSubject()).toBe("Licensed to a@b.com - Order 1");
  });
  it("returns the input unchanged for non-PDF bytes", async () => {
    const junk = new TextEncoder().encode("not a pdf");
    expect(await stampPdf(junk, "x")).toBe(junk);
  });
});

describe("slugs", () => {
  it("slugifies and validates handles", () => {
    expect(slugify("Ultimate Notion Template — 2026!")).toBe("ultimate-notion-template-2026");
    expect(HANDLE_RE.test("harsh")).toBe(true);
    expect(HANDLE_RE.test("-bad")).toBe(false);
    expect(HANDLE_RE.test("ab")).toBe(false);
  });
});
