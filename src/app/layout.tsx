import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "StrataRank — Evidence-Backed AI SEO Agent",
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
      <body className="min-h-screen bg-[#FAFAFA] text-[#09090B] antialiased selection:bg-[#1D4ED8]/15 selection:text-[#1D4ED8]">
        {children}
      </body>
    </html>
  );
}
