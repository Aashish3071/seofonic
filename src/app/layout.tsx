import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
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
        <Script id="seofonic-gtm" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            window.gtag = function gtag() { window.dataLayer.push(arguments); };
            window.gtag('js', new Date());
            window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });

            const script = document.createElement('script');
            script.async = true;
            script.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-PTZXRZ6M';
            document.head.appendChild(script);
          `}
        </Script>
        {children}
      </body>
    </html>
  );
}
