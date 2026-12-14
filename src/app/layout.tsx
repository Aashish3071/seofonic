import type { Metadata } from "next";
import "./globals.css";
import "./customer.css";
import { origin } from "@/lib/origin";
import { ogBase, shareImage } from "@/lib/seo";

export const metadata: Metadata = {
  metadataBase: new URL(origin()),
  applicationName: "Seofonic",
  openGraph: ogBase,
  twitter: { card: "summary_large_image", images: [shareImage] },
  title: "Seofonic | SEO and AI search for businesses and agencies",
  description:
    "Run a free website audit, review AI answers and improve the pages customers find in search. Try Seofonic for 7 days.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-[#0A0A0B] antialiased selection:bg-emerald-500/20 selection:text-emerald-900">
        {children}
      </body>
    </html>
  );
}
