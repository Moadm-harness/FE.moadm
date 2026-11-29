import type { ReactNode } from "react";
import { SectionIndex } from "@/components/section-index";

// The landing body, laid out like a chaptered report: each chapter has a colored panel on the left
// that stays put while its content scrolls on the right. Every chapter owns its panel, so when the
// next chapter arrives its panel slides up over the previous one.
export const CHAPTERS = [
  { id: "service", title: "SERVICE", label: "서비스 소개", bg: "#1b5e42", ink: "#ffffff" },
  { id: "why", title: "WHY MOADM", label: "왜 Moadm", bg: "#d4f56b", ink: "#171719" },
  { id: "how", title: "HOW IT WORKS", label: "작동 방식", bg: "#0f7a50", ink: "#ffffff" },
  { id: "safety", title: "SAFETY", label: "안전", bg: "#1e3b2e", ink: "#ffffff" },
  { id: "pricing", title: "PRICING", label: "가격", bg: "#2ee6a8", ink: "#171719" },
] as const;

export type ChapterId = (typeof CHAPTERS)[number]["id"];

export function Chapter({ id, children }: { id: ChapterId; children: ReactNode }) {
  const c = CHAPTERS.find((x) => x.id === id)!;
  return (
    <section id={id} className="!scroll-mt-0 md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div
        className="relative flex flex-col justify-between gap-10 overflow-hidden px-6 pt-28 pb-10 md:sticky md:top-0 md:h-screen md:pt-[140px] md:pb-16 lg:px-16 xl:pl-[120px]"
        style={{ background: c.bg, color: c.ink }}
      >
        {/* Glossy light from the top-left */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(90% 70% at 15% 0%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 60%)" }}
          aria-hidden
        />
        <div className="relative flex flex-col gap-3">
          <h2 className="font-mono text-[34px] leading-[1.1] font-bold tracking-[0.02em] lg:text-[46px]" style={{ fontFamily: "var(--font-jetbrains)" }}>
            {c.title}
          </h2>
          <p className="text-[17px] font-semibold opacity-80">{c.label}</p>
        </div>
        <SectionIndex current={id} chapters={CHAPTERS.map(({ id, title }) => ({ id, title }))} />
      </div>
      <div className="flex min-w-0 flex-col gap-16 overflow-x-clip px-6 py-16 md:px-12 md:pt-[140px] md:pb-32 lg:px-16">{children}</div>
    </section>
  );
}
