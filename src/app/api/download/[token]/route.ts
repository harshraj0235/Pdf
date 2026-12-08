import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { verifyJwt } from "@/lib/tokens";
import { storage } from "@/lib/storage";
import { stampPdf } from "@/lib/pdf";

// Short-lived signed link minted by the library page. Each request counts
// against the order's download limit.
export async function GET(_req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const claims = await verifyJwt<{ oid: string; typ: string }>(token);
  if (!claims || claims.typ !== "dl") return new Response("This download link has expired. Reopen your library page.", { status: 410 });

  const order = await db.order.findUnique({ where: { id: claims.oid }, include: { product: true } });
  if (!order || order.status !== "PAID") return new Response("Access to this purchase is not available.", { status: 403 });
  if (!order.product.fileKey) return new Response("No file attached.", { status: 404 });

  const counted = await db.order.updateMany({
    where: { id: order.id, downloadCount: { lt: env.downloadLimit } },
    data: { downloadCount: { increment: 1 } },
  });
  if (counted.count === 0) return new Response("Download limit reached. Contact the seller for help.", { status: 429 });

  let bytes = await storage().get(order.product.fileKey);
  const isPdf = order.product.fileType === "application/pdf" || order.product.fileName?.toLowerCase().endsWith(".pdf");
  if (isPdf && order.product.stampPdf) {
    bytes = await stampPdf(bytes, `Licensed to ${order.buyerEmail} - Order ${order.id}`);
  }
  const name = (order.product.fileName || "download").replace(/["\r\n]/g, "");
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": order.product.fileType || "application/octet-stream",
      "Content-Disposition": `attachment; filename="${name.replace(/[^\x20-\x7E]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
