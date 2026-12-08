import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { env } from "@/lib/env";

export default async function SiteNav() {
  const user = await currentUser();
  return (
    <>
    {env.allowTestPayments && (
      <div className="demo-banner">Demo mode: checkout uses test payments, no real money is charged.</div>
    )}
    <div className="container nav">
      <Link href="/" className="logo">SellKit</Link>
      <div className="links">
        <Link href="/library">My purchases</Link>
        {user ? (
          <Link href="/dashboard" className="btn small">Dashboard</Link>
        ) : (
          <>
            <Link href="/login">Log in</Link>
            <Link href="/signup" className="btn small">Start selling</Link>
          </>
        )}
      </div>
    </div>
    </>
  );
}
