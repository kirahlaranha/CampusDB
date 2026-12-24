import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Suspense } from "react";
import Navigation from "@/components/Navigation";
import "./globals.css";

export const metadata: Metadata = {
  title: "CampusDB | MIT Manipal",
  description: "Find student clubs, chapters and major student projects at MIT Manipal.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <header className="site-header">
          <div className="container bar">
            <Link className="brand" href="/">
              Campus<span>DB</span>
            </Link>
            <Suspense fallback={<Link href="/organizations">Explore organizations</Link>}>
              <Navigation />
            </Suspense>
          </div>
        </header>
        <main id="main">{children}</main>
        <footer className="site-footer">
          <div className="container bar">
            <span>CampusDB · An independent student project at MIT Manipal</span>
            <Link href="/organizations">Browse organizations</Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
