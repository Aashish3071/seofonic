import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Seofonic — Evidence-Backed AI SEO Employee",
  description:
    "Standalone B2B SaaS that researches, plans, drafts, QA-verifies, publishes, and monitors organic search optimization with human oversight.",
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
