import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { signJwt } from "@/lib/tokens";
import { formatMoney } from "@/lib/money";
import SiteNav from "@/components/SiteNav";
import Cover from "@/components/Cover";

export const metadata = { title: "Your purchase", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Purchase({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const order = await db.order.findUnique({ where: { accessToken: token }, include: { product: true, seller: true } });
  if (!order || order.status === "PENDING" || order.status === "FAILED") notFound();
  const p = order.product;
  const active = order.status === "PAID";
  const remaining = Math.max(0, env.downloadLimit - order.downloadCount);
  const dl = active && p.fileKey && remaining > 0 ? await signJwt({ oid: order.id, typ: "dl" }, env.downloadTtl) : null;

  return (
    <>
      <SiteNav />
      <div className="container" style={{ maxWidth: 720, padding: "24px 20px 60px" }}>
        <div className="card">
          <Cover coverKey={p.coverKey} title={p.title} />
          <h1 style={{ marginTop: 16 }}>{p.title}</h1>
          <p className="muted">
            by <Link href={`/s/${order.seller.handle}`}>{order.seller.name}</Link> · {order.amount ? formatMoney(order.amount, order.currency) : "Free"} ·{" "}
            {order.paidAt?.toLocaleDateString()} · Order {order.id}
          </p>

          {!active ? (
            <div className="error">Access to this purchase was removed because the payment was {order.status.toLowerCase()}.</div>
          ) : (
            <div className="grid" style={{ marginTop: 16 }}>
              {order.licenseKey && (
                <div><label>Your license key</label><code className="key">{order.licenseKey}</code></div>
              )}
              {p.kind === "LINK" && p.linkUrl && (
                <a className="btn brand" href={p.linkUrl} target="_blank" rel="noreferrer noopener">Open your content →</a>
              )}
              {p.fileKey && (dl ? (
                <div>
                  <a className="btn brand" href={`/api/download/${dl}`}>Download {p.fileName}</a>
                  <p className="hint">{remaining} download{remaining === 1 ? "" : "s"} left. The button link expires shortly; reload this page for a fresh one.</p>
                </div>
              ) : (
                <div className="error">Download limit reached. Contact the seller if you need more downloads.</div>
              ))}
            </div>
          )}
        </div>
        <p className="hint">Keep this page private: it&apos;s your personal access link. Bookmark it, or get it again from <Link href="/library">My purchases</Link>.</p>
      </div>
    </>
  );
}
