import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import SiteNav from "@/components/SiteNav";
import Cover from "@/components/Cover";

async function load(handle: string) {
  return db.user.findUnique({
    where: { handle: handle.toLowerCase() },
    include: { products: { where: { published: true }, orderBy: { createdAt: "desc" } } },
  });
}

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }) {
  const u = await load((await params).handle);
  return { title: u ? u.name : "Store not found", description: u?.bio ?? undefined };
}

export default async function Store({ params }: { params: Promise<{ handle: string }> }) {
  const seller = await load((await params).handle);
  if (!seller) notFound();
  return (
    <>
      <SiteNav />
      <div className="container" style={{ padding: "24px 20px 60px" }}>
        <h1>{seller.name}</h1>
        {seller.bio && <p className="muted prose">{seller.bio}</p>}
        <div className="grid cols-3" style={{ marginTop: 24 }}>
          {seller.products.map((p) => (
            <Link key={p.id} href={`/p/${p.slug}`} className="card" style={{ color: "inherit", textDecoration: "none" }}>
              <Cover coverKey={p.coverKey} title={p.title} />
              <h3 style={{ marginTop: 12 }}>{p.title}</h3>
              <b>{p.price === 0 ? "Free" : formatMoney(p.price, p.currency)}{p.payWhatYouWant ? "+" : ""}</b>
            </Link>
          ))}
        </div>
        {seller.products.length === 0 && <p className="muted">No products yet.</p>}
      </div>
    </>
  );
}
