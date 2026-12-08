import Link from "next/link";
import SiteNav from "@/components/SiteNav";
import { SignupForm } from "@/components/AuthForms";

export const metadata = { title: "Create your store" };

export default function Page() {
  return (
    <>
      <SiteNav />
      <div className="narrow">
        <h1>Create your store</h1>
        <SignupForm />
        <p className="muted">Already selling? <Link href="/login">Log in</Link></p>
      </div>
    </>
  );
}
