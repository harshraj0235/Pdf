import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { logout } from "@/app/actions";

export default async function DashLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <>
      <div className="container nav">
        <Link href="/" className="logo">SellKit</Link>
        <div className="links">
          <Link href={`/s/${user.handle}`}>View store</Link>
          <form action={logout}><button className="btn small secondary">Log out</button></form>
        </div>
      </div>
      <div className="container dash">
        <nav>
          <Link href="/dashboard">Overview</Link>
          <Link href="/dashboard/products">Products</Link>
          <Link href="/dashboard/sales">Sales</Link>
          <Link href="/dashboard/coupons">Coupons</Link>
          <Link href="/dashboard/settings">Payouts &amp; settings</Link>
        </nav>
        <main>{children}</main>
      </div>
    </>
  );
}
