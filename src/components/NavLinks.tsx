"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { signOutAction } from "@/app/actions/auth";

export default function NavLinks({ signedIn, admin }: { signedIn: boolean; admin: boolean }) {
  const path = usePathname();
  const [menu, setMenu] = useState(false);
  const [account, setAccount] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const accountButton = useRef<HTMLButtonElement>(null);

  function close() {
    setMenu(false);
    setAccount(false);
  }

  useEffect(() => {
    function outside(event: Event) {
      if (!nav.current?.contains(event.target as Node)) close();
    }
    window.addEventListener("pointerdown", outside);
    window.addEventListener("focusin", outside);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("pointerdown", outside);
      window.removeEventListener("focusin", outside);
      window.removeEventListener("resize", close);
    };
  }, []);

  function link(href: string, label: string) {
    const active = path === href || (href === "/organizations" && path.startsWith(href + "/"));
    return <Link href={href} aria-current={active ? "page" : undefined} onClick={close}>{label}</Link>;
  }

  return (
    <nav ref={nav} aria-label="Main" onKeyDown={(event) => {
      if (event.key !== "Escape") return;
      if (account) {
        setAccount(false);
        accountButton.current?.focus();
      } else if (menu) {
        setMenu(false);
        toggle.current?.focus();
      }
    }}>
      <button className="nav-toggle" ref={toggle} aria-label={menu ? "Close menu" : "Open menu"}
        aria-expanded={menu} aria-controls="nav-links" onClick={() => { setMenu(!menu); setAccount(false); }}>
        <svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d={menu ? "M5 5L19 19M19 5L5 19" : "M2 5H22M2 12H22M2 19H22"} />
        </svg>
      </button>
      <div className="nav-links" id="nav-links" data-open={menu}>
        {link("/portal", "Posts")}
        {link("/organizations", "Directory")}
        {signedIn ? <>
          {link("/dashboard", "Dashboard")}
          {admin && link("/admin", "Admin")}
          <div className="account">
            <button ref={accountButton} className="account-btn" onClick={() => setAccount(!account)}
              aria-controls="account-options" aria-expanded={account}>
              Account <span aria-hidden="true">▾</span>
            </button>
            <div className="account-options" id="account-options" hidden={!account}>
              {link("/dashboard/password", "Change Password")}
              <form action={signOutAction} onSubmit={close}>
                <button type="submit">Sign Out</button>
              </form>
            </div>
          </div>
        </> : link("/login", "Login")}
      </div>
    </nav>
  );
}
