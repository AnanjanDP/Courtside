import type { Metadata } from "next";
import { Suspense } from "react";
import { Brand } from "@/components/brand";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import "./globals.css";
import "./dashboard.css";
import "./odds.css";
import "./analytics.css";
import "./markets.css";
import "./assistant.css";

export const metadata: Metadata = {
  title: { default: "Courtside | NBA Analytics", template: "%s | Courtside" },
  description: "The Courtside workspace for NBA scores, statistics, odds, and developer integrations.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main-content">Skip to content</a>
        <Suspense fallback={<header className="site-header"><div className="header-inner"><Brand /></div></header>}><Navbar /></Suspense>
        <main id="main-content" className="site-main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
