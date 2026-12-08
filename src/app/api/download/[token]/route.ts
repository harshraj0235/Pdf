import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { verifyJwt } from "@/lib/tokens";
import { storage, safeFileName } from "@/lib/storage";
import { stampPdf } from "@/lib/pdf";

export const maxDuration = 60;

// Short-lived signed link minted by the library page. Each request counts
// against the order's download limit.
export async function GET(_req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const claims = await verifyJwt<{ oid: string; typ: string }>(token);
  if (!claims || claims.typ !== "dl") return new Response("This download link has expired. Reopen your library page.", { status: 410 });

  const order = await db.order.findUnique({ where: { id: claims.oid }, include: { product: true } });
  if (!order || order.status !== "PAID") return new Response("Access to this purchase is not available.", { status: 403 });
  const p = order.product;
  if (!p.fileKey) return new Response("No file attached.", { status: 404 });

  const counted = await db.order.updateMany({
    where: { id: order.id, downloadCount: { lt: env.downloadLimit } },
    data: { downloadCount: { increment: 1 } },
  });
  if (counted.count === 0) return new Response("Download limit reached. Contact the seller for help.", { status: 429 });

  const store = storage();
  const name = p.fileName || "download";
  const isPdf = p.fileType === "application/pdf" || name.toLowerCase().endsWith(".pdf");
  const stamp = isPdf && p.stampPdf;
  const stampLine = `Licensed to ${order.buyerEmail} - Order ${order.id}`;

  // Cloud storage: hand the browser an expiring URL so large files never pass
  // through the server (serverless response limits). Stamped PDFs are made once
  // per order and stored next to the original.
  if (store.signedUrl) {
    let key = p.fileKey;
    if (stamp) {
      const stampedKey = `stamped/${order.id}/${safeFileName(name)}`;
      if (!(await store.stat(stampedKey))) {
        const stamped = await stampPdf(await store.get(p.fileKey), stampLine);
        await store.put(stampedKey, stamped, "application/pdf");
      }
      key = stampedKey;
    }
    return Response.redirect(await store.signedUrl(key, 120), 302);
  }

  let bytes = await store.get(p.fileKey);
  if (stamp) bytes = await stampPdf(bytes, stampLine);
  const clean = name.replace(/["\r\n]/g, "");
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": p.fileType || "application/octet-stream",
      "Content-Disposition": `attachment; filename="${clean.replace(/[^\x20-\x7E]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(clean)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
