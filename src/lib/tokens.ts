import { SignJWT, jwtVerify } from "jose";
import { randomBytes, createHmac, timingSafeEqual } from "node:crypto";
import { env } from "./env";

const key = () => new TextEncoder().encode(env.authSecret);

export function randomToken(bytes = 24) {
  return randomBytes(bytes).toString("base64url");
}

export async function signJwt(payload: Record<string, unknown>, expiresIn: string | number) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(typeof expiresIn === "number" ? Math.floor(Date.now() / 1000) + expiresIn : expiresIn)
    .sign(key());
}

export async function verifyJwt<T = Record<string, unknown>>(token: string): Promise<T | null> {
  try {
    const { payload } = await jwtVerify(token, key());
    return payload as T;
  } catch {
    return null;
  }
}

/** Constant-time HMAC-SHA256 hex check (used for Razorpay signatures). */
export function hmacValid(secret: string, data: string, signatureHex: string) {
  const expected = createHmac("sha256", secret).update(data).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signatureHex || "");
  return a.length === b.length && timingSafeEqual(a, b);
}
