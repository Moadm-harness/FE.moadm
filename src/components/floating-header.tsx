"use client";

import { useEffect, useState, type ReactNode } from "react";

// Full-width bar at the top; once the page scrolls, it shrinks into a floating pill (md and up).
export function FloatingHeader({ children }: { children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      data-scrolled={scrolled}
      className="group sticky top-0 z-30 transition-[padding] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none md:data-[scrolled=true]:px-4 md:data-[scrolled=true]:pt-3"
    >
      <div className="mx-auto max-w-[100vw] border-b border-line bg-white/90 backdrop-blur transition-[max-width,border-radius,background-color,box-shadow,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none md:group-data-[scrolled=true]:max-w-[880px] md:group-data-[scrolled=true]:rounded-full md:group-data-[scrolled=true]:border md:group-data-[scrolled=true]:border-white/70 md:group-data-[scrolled=true]:bg-white/60 md:group-data-[scrolled=true]:backdrop-blur-xl md:group-data-[scrolled=true]:backdrop-saturate-150 md:group-data-[scrolled=true]:shadow-[0_8px_30px_rgba(23,23,25,0.10),inset_0_1px_0_rgba(255,255,255,0.9)]">
        {children}
      </div>
    </div>
  );
}
