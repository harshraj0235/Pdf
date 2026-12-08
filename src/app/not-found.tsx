import Link from "next/link";
export default function NotFound() {
  return <div className="narrow"><h1>Not found</h1><p>This page doesn&apos;t exist or is no longer available.</p><Link href="/">Home</Link></div>;
}
