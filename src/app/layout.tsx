import type { Metadata } from "next";
import "./globals.css";
import "./customer.css";

export const metadata: Metadata = {
  title: "Seofonic | Make your business easier to find",
  description:
    "Check your website, discover what customers search for and plan useful content with Seofonic.",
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
