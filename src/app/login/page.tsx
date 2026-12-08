import Link from "next/link";
import SiteNav from "@/components/SiteNav";
import { LoginForm } from "@/components/AuthForms";

export const metadata = { title: "Log in" };

export default function Page() {
  return (
    <>
      <SiteNav />
      <div className="narrow">
        <h1>Log in</h1>
        <LoginForm />
        <p className="muted">New here? <Link href="/signup">Create a store</Link></p>
      </div>
    </>
  );
}
