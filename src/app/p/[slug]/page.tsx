import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { formatMoney } from "@/lib/money";
import SiteNav from "@/components/SiteNav";
import Cover from "@/components/Cover";
import BuyBox from "@/components/BuyBox";

async function load(slug: string) {
  return db.product.findFirst({ where: { slug, published: true }, include: { seller: true } });
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const p = await load((await params).slug);
  return { title: p?.title ?? "Product not found", description: p?.description.slice(0, 160) };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const product = await load((await params).slug);
  if (!product) notFound();
  await db.product.update({ where: { id: product.id }, data: { views: { increment: 1 } } });

  const s = product.seller;
  const methods: ("stripe" | "razorpay" | "test")[] = [];
  if (env.stripeEnabled && s.stripeChargesOn && s.stripeAccountId) methods.push("stripe");
  if (env.razorpayEnabled && s.razorpayAccountId && product.currency === "inr") methods.push("razorpay");
  if (env.allowTestPayments) methods.push("test");

  const what =
    product.kind === "LINK" ? "Instant access link" :
    product.kind === "LICENSE" ? "License key" + (product.fileName ? " + download" : "") :
    product.fileName ? `${product.fileName.split(".").pop()?.toUpperCase()} file${product.fileSize ? ` · ${product.fileSize < 1048576 ? Math.max(1, Math.round(product.fileSize / 1024)) + " KB" : (product.fileSize / 1048576).toFixed(1) + " MB"}` : ""}` : "Digital download";

  return (
    <>
      <SiteNav />
      <div className="container product-layout">
        <div>
          <Cover coverKey={product.coverKey} title={product.title} />
          <h1 style={{ marginTop: 20 }}>{product.title}</h1>
          <p className="muted">by <Link href={`/s/${s.handle}`}>{s.name}</Link></p>
          <div className="prose">{product.description}</div>
        </div>
        <aside>
          <div className="card" style={{ position: "sticky", top: 16 }}>
            <div className="price">{product.price === 0 && !product.payWhatYouWant ? "Free" : formatMoney(product.price, product.currency)}{product.payWhatYouWant ? "+" : ""}</div>
            <p className="muted" style={{ marginTop: 4 }}>{what}</p>
            <BuyBox
              productId={product.id}
              currency={product.currency}
              price={product.price}
              payWhatYouWant={product.payWhatYouWant}
              minPrice={product.minPrice}
              methods={methods}
            />
            <p className="hint">Delivered instantly by email and in your library. Secure payment.</p>
          </div>
        </aside>
      </div>
    </>
  );
}
