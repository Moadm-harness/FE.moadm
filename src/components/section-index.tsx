"use client";

import { jump } from "@/components/nav-links";

// Chapter list at the bottom of each colored panel; the current chapter is marked with an arrow.
export function SectionIndex({ current, chapters }: { current: string; chapters: { id: string; title: string }[] }) {
  return (
    <nav aria-label="섹션 목차" className="relative hidden md:block">
      <ul className="flex flex-col gap-1.5 font-mono text-[15px] font-bold tracking-[0.04em] lg:text-[17px]" style={{ fontFamily: "var(--font-jetbrains)" }}>
        {chapters.map((c) => (
          <li key={c.id}>
            <a
              href={`/#${c.id}`}
              onClick={(e) => jump(e, c.id)}
              aria-current={c.id === current ? "true" : undefined}
              className={`flex items-center gap-2 transition-opacity ${c.id === current ? "opacity-100" : "opacity-55 hover:opacity-90"}`}
            >
              <span className="w-4" aria-hidden>
                {c.id === current ? "→" : ""}
              </span>
              {c.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
