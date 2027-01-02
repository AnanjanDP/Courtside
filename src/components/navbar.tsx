"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { navigation } from "@/lib/workspace";

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="header-inner">
        <Brand />
        <nav className={`main-nav ${open ? "is-open" : ""}`} aria-label="Main navigation" id="main-navigation">
          {navigation.map((item) => (
            <Link key={item.href} href={item.href} onClick={() => setOpen(false)}
              className={`nav-link ${pathname === item.href || (item.href === "/scores" && (pathname.startsWith("/games/") || pathname.startsWith("/scores/"))) || (item.href === "/standings" && pathname.startsWith("/teams/")) || (item.href === "/statistics" && pathname.startsWith("/players/")) || (item.href === "/odds" && (pathname.startsWith("/odds/") || pathname === "/markets")) ? "active" : ""}`}
              aria-current={pathname === item.href ? "page" : undefined}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="header-actions">
          <span className="phase-pill"><span className="status-dot" /> Public feed</span>
          <Button className="menu-toggle" variant="ghost" size="icon" aria-label={open ? "Close navigation" : "Open navigation"}
            aria-expanded={open} aria-controls="main-navigation" onClick={() => setOpen(!open)}>
            {open ? <X size={21} /> : <Menu size={21} />}
          </Button>
        </div>
      </div>
    </header>
  );
}
