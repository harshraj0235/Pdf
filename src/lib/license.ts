import { randomBytes } from "node:crypto";

// Crockford-like alphabet without ambiguous characters (0/O, 1/I/L)
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function generateLicenseKey(groups = 4, size = 5) {
  const bytes = randomBytes(groups * size);
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]);
  const parts: string[] = [];
  for (let i = 0; i < groups; i++) parts.push(chars.slice(i * size, (i + 1) * size).join(""));
  return parts.join("-");
}

export function isLicenseKeyFormat(key: string) {
  return /^[A-Z2-9]{5}(-[A-Z2-9]{5}){3}$/.test(key);
}
