import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import Navigation from "@/components/Navigation";
import ThemeToggle from "@/components/ThemeToggle";
import "./globals.css";

export const metadata: Metadata = {
  title: "CampusDB | MIT Manipal",
  description: "Find student clubs, workshops, events and recruitment at MIT Manipal.",
};

// Apply the saved theme before first paint. Light is the default, even in a dark browser.
const initTheme = 'try { if(localStorage.getItem("campusdb-theme")==="dark") document.documentElement.dataset.theme="dark"; } catch {}';

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: initTheme }} /></head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <header className="site-header">
          <div className="container bar">
            <Link className="brand" href="/portal">Campus<span>DB</span></Link>
            <Suspense fallback={<Link href="/organizations">Directory</Link>}>
              <Navigation />
            </Suspense>
          </div>
        </header>
        <main id="main">{children}</main>
        <footer className="site-footer">
          <div className="container bar">
            <span>CampusDB · An independent student project at MIT Manipal</span>
            <Link href="/home">About CampusDB</Link>
            <span>Built by{" "}
              <a href="https://www.linkedin.com/in/kirahl-aranha/" target="_blank" rel="noreferrer">Kirahl</a>
              {" "}and{" "}
              <a href="https://www.linkedin.com/in/krishna-rastogi-b74b981ba/" target="_blank" rel="noreferrer">Krishna</a>
            </span>
          </div>
        </footer>
        <ThemeToggle />
      </body>
    </html>
  );
}
