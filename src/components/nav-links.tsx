"use client";

import Link from "next/link";
import type { MouseEvent } from "react";

// Section links scroll within the landing page; page links (/kits) navigate normally.
const NAV = [
  { id: "service", label: "서비스 소개" },
  { id: "why", label: "왜 Moadm" },
  { id: "how", label: "작동 방식" },
  { id: "pricing", label: "가격" },
  { href: "/kits", label: "AI Kit 둘러보기" },
];

// Plain hash links get interrupted by the Next router's own scroll handling,
// so scroll explicitly. scroll-margin-top in globals.css keeps the section below the sticky header.
function jump(e: MouseEvent<HTMLAnchorElement>, id: string) {
  const el = document.getElementById(id);
  if (!el) return; // not on the landing page: let the browser go to /#id
  e.preventDefault();
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  history.replaceState(null, "", `#${id}`);
}

export function NavLinks({ className }: { className: string }) {
  return (
    <nav className={className} aria-label="주요 메뉴">
      {NAV.map((n) =>
        n.href ? (
          <Link key={n.href} href={n.href} className="shrink-0 hover:text-ink">
            {n.label}
          </Link>
        ) : (
          <a key={n.id} href={`/#${n.id}`} onClick={(e) => jump(e, n.id!)} className="shrink-0 hover:text-ink">
            {n.label}
          </a>
        ),
      )}
    </nav>
  );
}
