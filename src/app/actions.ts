"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession, hashPassword, requireUser, verifyPassword } from "@/lib/auth";
import { HANDLE_RE, uniqueSlug } from "@/lib/slug";
import { isCurrency, toMinorUnits, minimumCharge } from "@/lib/money";
import { COVER_KEY_RE, FILE_KEY_RE, newKey, storage } from "@/lib/storage";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { libraryLinksEmail, sendEmail } from "@/lib/email";
import { env } from "@/lib/env";

export type FormState = { error?: string; ok?: string } | undefined;

const MAX_FILE = 500 * 1024 * 1024;
const MAX_COVER = 5 * 1024 * 1024;

async function limited(bucket: string, limit: number, windowMs: number) {
  const ip = clientIp(await headers());
  return !rateLimit(`${bucket}:${ip}`, limit, windowMs);
}

// ---------- auth ----------

const signupSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  handle: z.string().trim().toLowerCase().regex(HANDLE_RE, "Handle: 3–30 letters, numbers or dashes"),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
});

export async function signup(_: FormState, fd: FormData): Promise<FormState> {
  if (await limited("signup", 10, 60 * 60_000)) return { error: "Too many attempts. Try again later." };
  const parsed = signupSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { name, email, handle, password } = parsed.data;
  const RESERVED = ["admin", "api", "dashboard", "login", "signup", "library", "support", "www"];
  if (RESERVED.includes(handle)) return { error: "That handle is reserved" };
  const clash = await db.user.findFirst({ where: { OR: [{ email }, { handle }] } });
  if (clash) return { error: clash.email === email ? "An account with this email exists" : "That handle is taken" };
  const user = await db.user.create({ data: { name, email, handle, passwordHash: await hashPassword(password) } });
  await createSession(user.id);
  redirect("/dashboard");
}

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  if (await limited("login", 20, 15 * 60_000)) return { error: "Too many attempts. Try again later." };
  const email = String(fd.get("email") || "").trim().toLowerCase();
  const password = String(fd.get("password") || "");
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) return { error: "Wrong email or password" };
  await createSession(user.id);
  redirect("/dashboard");
}

export async function logout() {
  await destroySession();
  redirect("/");
}

// ---------- products ----------

const productSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(120),
  description: z.string().trim().max(20_000),
  kind: z.enum(["FILE", "LINK", "LICENSE"]),
  currency: z.string().refine(isCurrency, "Unsupported currency"),
  price: z.string(),
  minPrice: z.string().optional(),
  linkUrl: z.string().trim().optional(),
});

export async function saveProduct(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = String(fd.get("id") || "");
  const parsed = productSchema.safeParse({
    title: fd.get("title"),
    description: fd.get("description") ?? "",
    kind: fd.get("kind"),
    currency: fd.get("currency"),
    price: fd.get("price"),
    minPrice: fd.get("minPrice") || undefined,
    linkUrl: fd.get("linkUrl") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;

  const price = toMinorUnits(d.price);
  if (price === null) return { error: "Price must be a number like 9 or 9.99" };
  const payWhatYouWant = fd.get("payWhatYouWant") === "on";
  const minPrice = payWhatYouWant ? toMinorUnits(d.minPrice ?? "0") ?? 0 : 0;
  if (price !== 0 && price < minimumCharge(d.currency)) return { error: "Price is below the minimum charge (use 0 for free)" };
  if (payWhatYouWant && minPrice > price) return { error: "Minimum price can't exceed the suggested price" };

  let linkUrl: string | null = null;
  if (d.kind === "LINK") {
    try {
      const u = new URL(d.linkUrl || "");
      if (!["http:", "https:"].includes(u.protocol)) throw new Error();
      linkUrl = u.toString();
    } catch {
      return { error: "Enter a valid https:// link for the content buyers get" };
    }
  }

  const existing = id ? await db.product.findFirst({ where: { id, sellerId: user.id } }) : null;
  if (id && !existing) return { error: "Product not found" };

  const data: Record<string, unknown> = {
    title: d.title,
    description: d.description,
    kind: d.kind,
    currency: d.currency,
    price,
    payWhatYouWant,
    minPrice,
    linkUrl,
    stampPdf: fd.get("stampPdf") === "on",
    published: fd.get("published") === "on",
  };

  const file = fd.get("file");
  const uploadedFile = String(fd.get("uploadedFileKey") || "");
  if (uploadedFile) {
    // Uploaded directly from the browser to blob storage.
    if (!FILE_KEY_RE(user.id).test(uploadedFile)) return { error: "Invalid file upload" };
    const st = await storage().stat(uploadedFile);
    if (!st) return { error: "Upload not found. Please try again." };
    if (existing?.fileKey && existing.fileKey !== uploadedFile) await storage().delete(existing.fileKey).catch(() => {});
    Object.assign(data, {
      fileKey: uploadedFile,
      fileName: String(fd.get("uploadedFileName") || uploadedFile.split("/").pop()).slice(0, 200),
      fileType: st.contentType || "application/octet-stream",
      fileSize: st.size,
    });
  } else if (file instanceof File && file.size > 0) {
    if (file.size > MAX_FILE) return { error: "File is larger than 500 MB" };
    const key = newKey("files", user.id, file.name);
    await storage().put(key, new Uint8Array(await file.arrayBuffer()), file.type || "application/octet-stream");
    if (existing?.fileKey) await storage().delete(existing.fileKey).catch(() => {});
    Object.assign(data, { fileKey: key, fileName: file.name.slice(0, 200), fileType: file.type || "application/octet-stream", fileSize: file.size });
  }

  const cover = fd.get("cover");
  const uploadedCover = String(fd.get("uploadedCoverKey") || "");
  if (uploadedCover) {
    if (!COVER_KEY_RE(user.id).test(uploadedCover) || !(await storage().stat(uploadedCover))) return { error: "Invalid cover upload" };
    if (existing?.coverKey && existing.coverKey !== uploadedCover) await storage().delete(existing.coverKey).catch(() => {});
    data.coverKey = uploadedCover;
  } else if (cover instanceof File && cover.size > 0) {
    if (cover.size > MAX_COVER) return { error: "Cover image must be under 5 MB" };
    if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(cover.type)) return { error: "Cover must be PNG, JPEG, WebP or GIF" };
    const key = newKey("covers", user.id, cover.name);
    await storage().put(key, new Uint8Array(await cover.arrayBuffer()), cover.type);
    if (existing?.coverKey) await storage().delete(existing.coverKey).catch(() => {});
    data.coverKey = key;
  }

  const hasFile = data.fileKey || existing?.fileKey;
  if (d.kind === "FILE" && data.published && !hasFile) return { error: "Upload the file before publishing" };

  if (existing) {
    await db.product.update({ where: { id: existing.id }, data });
  } else {
    await db.product.create({ data: { ...(data as any), sellerId: user.id, slug: uniqueSlug(d.title) } });
  }
  revalidatePath("/dashboard/products");
  redirect("/dashboard/products");
}

export async function deleteProduct(fd: FormData) {
  const user = await requireUser();
  const id = String(fd.get("id"));
  const p = await db.product.findFirst({ where: { id, sellerId: user.id }, include: { _count: { select: { orders: true } } } });
  if (!p) return;
  if (p._count.orders > 0) {
    // Keep products with sales so buyers keep access; just unpublish.
    await db.product.update({ where: { id }, data: { published: false } });
  } else {
    await db.product.delete({ where: { id } });
    if (p.fileKey) await storage().delete(p.fileKey).catch(() => {});
    if (p.coverKey) await storage().delete(p.coverKey).catch(() => {});
  }
  revalidatePath("/dashboard/products");
}

// ---------- coupons ----------

export async function createCoupon(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const code = String(fd.get("code") || "").trim().toUpperCase();
  const percentOff = Number(fd.get("percentOff"));
  const maxUses = fd.get("maxUses") ? Number(fd.get("maxUses")) : null;
  const expires = String(fd.get("expiresAt") || "");
  if (!/^[A-Z0-9_-]{3,30}$/.test(code)) return { error: "Code: 3–30 letters, numbers, - or _" };
  if (!Number.isInteger(percentOff) || percentOff < 1 || percentOff > 100) return { error: "Discount must be 1–100%" };
  if (maxUses !== null && (!Number.isInteger(maxUses) || maxUses < 1)) return { error: "Max uses must be a positive number" };
  try {
    await db.coupon.create({
      data: { sellerId: user.id, code, percentOff, maxUses, expiresAt: expires ? new Date(`${expires}T23:59:59Z`) : null },
    });
  } catch {
    return { error: "You already have a coupon with this code" };
  }
  revalidatePath("/dashboard/coupons");
  return { ok: `Coupon ${code} created` };
}

export async function toggleCoupon(fd: FormData) {
  const user = await requireUser();
  const c = await db.coupon.findFirst({ where: { id: String(fd.get("id")), sellerId: user.id } });
  if (c) await db.coupon.update({ where: { id: c.id }, data: { active: !c.active } });
  revalidatePath("/dashboard/coupons");
}

// ---------- settings ----------

export async function saveProfile(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const name = String(fd.get("name") || "").trim().slice(0, 80);
  const bio = String(fd.get("bio") || "").trim().slice(0, 500);
  const rzp = String(fd.get("razorpayAccountId") || "").trim();
  if (!name) return { error: "Name is required" };
  if (rzp && !/^acc_[A-Za-z0-9]{10,20}$/.test(rzp)) return { error: "Razorpay linked account id looks like acc_XXXXXXXXXXXXXX" };
  await db.user.update({ where: { id: user.id }, data: { name, bio, razorpayAccountId: rzp || null } });
  revalidatePath("/dashboard/settings");
  return { ok: "Saved" };
}

// ---------- buyers ----------

export async function emailLibraryLinks(_: FormState, fd: FormData): Promise<FormState> {
  if (await limited("library", 5, 15 * 60_000)) return { error: "Too many requests. Try again later." };
  const email = String(fd.get("email") || "").trim().toLowerCase();
  if (!z.string().email().safeParse(email).success) return { error: "Enter a valid email" };
  const orders = await db.order.findMany({
    where: { buyerEmail: email, status: "PAID" },
    include: { product: { select: { title: true } } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  if (orders.length) {
    const mail = libraryLinksEmail(orders.map((o) => ({ title: o.product.title, url: `${env.appUrl}/library/${o.accessToken}` })));
    await sendEmail({ to: email, ...mail });
  }
  // Same answer whether or not purchases exist, so emails can't be probed.
  return { ok: "If that email has purchases, we've sent the links to it." };
}
