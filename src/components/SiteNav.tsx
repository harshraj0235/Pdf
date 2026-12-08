import Link from "next/link";
import { currentUser } from "@/lib/auth";

export default async function SiteNav() {
  const user = await currentUser();
  return (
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
  );
}
