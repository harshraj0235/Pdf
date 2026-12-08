import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "SellKit — sell digital products with cards & UPI", template: "%s · SellKit" },
  description: "Sell PDFs, templates, software and courses. Card and UPI payments, instant delivery, anti-piracy, low fees.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
