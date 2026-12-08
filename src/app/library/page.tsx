import SiteNav from "@/components/SiteNav";
import LibraryLookup from "@/components/LibraryLookup";

export const metadata = { title: "My purchases" };

export default function Library() {
  return (
    <>
      <SiteNav />
      <div className="narrow">
        <h1>Find your purchases</h1>
        <p className="muted">Enter the email you used at checkout and we&apos;ll send you links to everything you&apos;ve bought.</p>
        <LibraryLookup />
      </div>
    </>
  );
}
