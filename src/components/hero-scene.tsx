"use client";

import { useEffect, useRef } from "react";
import { ButtonLink } from "@/components/landing-ui";
import { siAtlassian, siClaude, siCursor, siFigma, siGithub, siGooglegemini, siNotion, siSupabase, siUnity, siVercel } from "simple-icons";

// AI tools and the plugins / MCP servers / connectors a kit can wire up, floating around the hero as app icons.
// Glyphs come from simple-icons; Adobe is not in it, so its path is inlined. Codex and Grok use the icon images in /public/logos.
const ADOBE = "M9.07 1H0v22L9.07 1zm5.86 0H24v22L14.93 1zM12 9.11 17.67 23h-3.71l-1.7-4.33H8.1L12 9.11z";
// zoom crops the margin baked into the source screenshot.
type Logo = { name: string; bg: string; fg: string; path?: string; img?: string; zoom?: number; code?: boolean };
const LOGOS: Logo[] = [
  { name: "Claude", bg: "#fff", fg: `#${siClaude.hex}`, path: siClaude.path },
  { name: "Codex", bg: "#f4f4f6", fg: "#000", img: "/logos/codex.png", zoom: 1.25 },
  { name: "Gemini", bg: "#fff", fg: `#${siGooglegemini.hex}`, path: siGooglegemini.path },
  { name: "Grok", bg: "#1c1c1c", fg: "#fff", img: "/logos/grok.png", zoom: 1.15 },
  { name: "Cursor", bg: "#000", fg: "#fff", path: siCursor.path },
  { name: "Unity", bg: "#fff", fg: "#000", path: siUnity.path },
  { name: "Atlassian", bg: "#1d1d1f", fg: `#${siAtlassian.hex}`, path: siAtlassian.path },
  { name: "Adobe", bg: "#eb1000", fg: "#fff", path: ADOBE },
  { name: "Supabase", bg: "#1c1c1c", fg: `#${siSupabase.hex}`, path: siSupabase.path },
  { name: "Vercel", bg: "#000", fg: "#fff", path: siVercel.path },
  { name: "Notion", bg: "#fff", fg: "#000", path: siNotion.path },
  { name: "MCP", bg: "#1c1c1c", fg: "#fff", code: true },
  { name: "GitHub", bg: "#181717", fg: "#fff", path: siGithub.path },
  { name: "Figma", bg: "#1e1e1e", fg: `#${siFigma.hex}`, path: siFigma.path },
];
// [x %, y %, float duration s, delay s, desktop only]. Kept to the edges so the headline stays clear.
const SPOTS: [number, number, number, number, boolean?][] = [
  // top row (the only row below 1024px)
  [7, 9, 7, 0], [27, 6, 8, 1.2], [45, 10, 6.5, 0.4], [72, 6, 7.5, 2], [93, 10, 9, 0.8],
  // bottom row, kept above the fold (the panel starts below the header); wide screens only
  [7, 78, 6.8, 1.6, true], [27, 76, 8.4, 2.4, true], [73, 76, 6.2, 1, true], [93, 78, 8.8, 2.8, true],
  // sides, wide screens only
  [3, 34, 7.8, 0.6, true], [3, 56, 6.6, 1.8, true], [16, 66, 7.2, 0.2, true], [97, 34, 8.2, 1.4, true], [97, 56, 7.4, 2.2, true],
]

const clamp = (v: number) => Math.min(Math.max(v, 0), 1);
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

// Moves each visible logo from its spot toward a ring inside the closing circle, shrinking as it goes.
// t: 0 = at its spot, 1 = in the ring. D: final circle diameter.
function gather(panel: HTMLElement, t: number, D: number) {
  const logos = [...panel.querySelectorAll<HTMLElement>("[data-logo]")].filter((l) => l.offsetWidth);
  const cx = panel.clientWidth / 2, cy = panel.clientHeight / 2, ring = D * 0.33;
  // Each logo keeps its direction from the center, so they slide straight in without crossing,
  // then the ring spaces them evenly in that same order.
  const items = logos
    .map((l) => {
      const x = l.offsetLeft + l.offsetWidth / 2, y = l.offsetTop + l.offsetHeight / 2;
      return { l, x, y, a: Math.atan2(y - cy, x - cx) };
    })
    .sort((p, q) => p.a - q.a);
  items.forEach(({ l, x, y }, i) => {
    if (!t) {
      l.style.transform = "";
      return;
    }
    const a = items[0].a + (i / items.length) * Math.PI * 2;
    const dx = cx + Math.cos(a) * ring - x, dy = cy + Math.sin(a) * ring - y;
    l.style.transform = `translate(${dx * t}px, ${dy * t}px) scale(${1 - 0.55 * t})`;
  });
}

// Desktop: the section is two screens tall; while it scrolls, the full-bleed green panel
// closes into a circle and the headline gives way to a split line around it.
// Mobile and reduced motion: the panel stays full (no morph).
export function HeroScene() {
  const section = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const intro = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wide = window.matchMedia("(min-width: 768px) and (prefers-reduced-motion: no-preference)");
    let frame = 0;
    const update = () => {
      frame = 0;
      const s = section.current, el = panel.current;
      if (!s || !el) return;
      if (!wide.matches) {
        el.style.clipPath = "";
        s.style.setProperty("--fade", "1");
        s.style.setProperty("--split", "0");
        if (intro.current) intro.current.style.visibility = "";
        gather(el, 0, 0);
        return;
      }
      const r = s.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - window.innerHeight));
      const m = ease(clamp((p - 0.05) / 0.7)); // panel → circle
      const W = el.clientWidth, H = el.clientHeight, D = Math.min(H * 0.46, 340);
      const ix = ((W - D) / 2) * m, iy = ((H - D) / 2) * m;
      el.style.clipPath = `inset(${iy}px ${ix}px ${iy}px ${ix}px round ${(D / 2) * m}px)`;
      const fade = 1 - clamp(p / 0.3);
      s.style.setProperty("--fade", String(fade));
      // Faded-out buttons must not stay clickable or focusable.
      if (intro.current) intro.current.style.visibility = fade < 0.02 ? "hidden" : "";
      s.style.setProperty("--split", String(ease(clamp((p - 0.45) / 0.4))));
      s.style.setProperty("--d", `${D}px`);
      gather(el, m, D);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    wide.addEventListener("change", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      wide.removeEventListener("change", onScroll);
    };
  }, []);

  const split = (dir: 1 | -1) => ({
    opacity: "var(--split)",
    transform: `translate(calc((1 - var(--split)) * ${dir * 80}px), -50%)`,
  });

  return (
    <section ref={section} className="relative md:h-[200vh] motion-reduce:md:h-auto" style={{ "--fade": 1, "--split": 0 } as React.CSSProperties}>
      <div className="relative md:sticky md:top-0 md:h-screen">
        {/* Around the closed circle: a soft halo, a pale echo and a gradient ring, each slowly morphing
            like a liquid blob (keyframes in globals.css). The wrappers handle the scroll-in scale. */}
        <div className="pointer-events-none absolute inset-0 hidden items-center justify-center overflow-hidden md:flex" aria-hidden>
          <div className="absolute" style={{ opacity: "var(--split)", transform: "scale(calc(1.3 - var(--split) * 0.3))" }}>
            <div
              className="blob-morph aspect-square blur-xl"
              style={{
                width: "calc(var(--d, 340px) * 1.9)",
                animationDuration: "14s",
                background: "radial-gradient(circle, rgba(46,230,168,0.30) 0%, rgba(212,245,107,0.20) 45%, rgba(255,255,255,0) 72%)",
              }}
            />
          </div>
          <div className="absolute" style={{ opacity: "var(--split)", transform: "scale(calc(1.2 - var(--split) * 0.2))" }}>
            <div
              className="blob-morph aspect-square opacity-35"
              style={{
                width: "calc(var(--d, 340px) + 96px)",
                animationDuration: "9s",
                animationDirection: "reverse",
                background: "linear-gradient(100deg, #0fbf7a, #2ee6a8 45%, #d4f56b)",
              }}
            />
          </div>
          <div className="absolute" style={{ opacity: "var(--split)", transform: "scale(calc(1.25 - var(--split) * 0.25))" }}>
            <div
              className="blob-morph aspect-square"
              style={{
                width: "calc(var(--d, 340px) + 64px)",
                animationDuration: "7s",
                background: "linear-gradient(100deg, #0fbf7a, #2ee6a8 45%, #d4f56b)",
              }}
            />
          </div>
        </div>

        {/* Split line around the circle, revealed as the panel closes */}
        {/* Each line sits a fixed gap outside the ring (ring = 32px past the circle), so it never crowds the circle. */}
        <div className="pointer-events-none absolute inset-0 hidden overflow-x-clip md:block" aria-hidden>
          <p
            className="absolute top-1/2 -translate-y-1/2 text-right text-[clamp(26px,3.6vw,52px)] leading-tight font-bold tracking-[-0.03em]"
            style={{ ...split(-1), right: "calc(50% + var(--d, 340px) / 2 + 96px)", maxWidth: "calc(50% - var(--d, 340px) / 2 - 112px)" }}
          >
            흩어진 도구를
          </p>
          <p
            className="absolute top-1/2 -translate-y-1/2 text-[clamp(26px,3.6vw,52px)] leading-tight font-bold tracking-[-0.03em]"
            style={{ ...split(1), left: "calc(50% + var(--d, 340px) / 2 + 96px)", maxWidth: "calc(50% - var(--d, 340px) / 2 - 112px)" }}
          >
            AI Kit 하나로
          </p>
        </div>

        <div ref={panel} className="relative overflow-hidden text-white will-change-[clip-path] md:absolute md:inset-0"
          // Lit from the top-left so the surface reads glossy rather than flat.
          style={{ background: "radial-gradient(120% 90% at 30% 15%, #45b383 0%, #2e8a60 55%, #23704d 100%)" }}
        >
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: "linear-gradient(160deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0) 40%)" }}
            aria-hidden
          />
          <ul aria-hidden>
            {LOGOS.map((logo, i) => {
              const [x, y, dur, delay, wideOnly] = SPOTS[i];
              return (
                // The li carries the scroll-driven move into the circle; the inner tile keeps the idle float.
                <li
                  key={logo.name}
                  title={logo.name}
                  data-logo
                  className={`absolute will-change-transform ${wideOnly ? "hidden lg:block" : ""}`}
                  // Anchor right/bottom logos from those edges so they never spill off screen.
                  style={{
                    ...(x > 50 ? { right: `${100 - x}%` } : { left: `${x}%` }),
                    ...(y > 50 ? { bottom: `${100 - y}%` } : { top: `${y}%` }),
                  }}
                >
                  <div
                    className="hero-float relative flex size-11 items-center justify-center overflow-hidden rounded-[12px] shadow-[0_10px_30px_rgba(0,0,0,0.30),inset_0_1px_0_rgba(255,255,255,0.45)] ring-1 ring-white/20 md:size-16 md:rounded-[14px]"
                    style={{ background: logo.bg, color: logo.fg, animationDuration: `${dur}s`, animationDelay: `${delay}s` }}
                  >
                    {logo.path && (
                      <svg viewBox="0 0 24 24" className="size-6 md:size-8" fill="currentColor">
                        <path d={logo.path} />
                      </svg>
                    )}
                    {logo.code && (
                      <svg viewBox="0 0 24 24" className="size-6 md:size-8" fill="none" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <path d="m8 7-5 5 5 5" stroke="#7aa2f7" />
                        <path d="m16 7 5 5-5 5" stroke="#7aa2f7" />
                        <path d="m14 4-4 16" stroke="#f7768e" />
                      </svg>
                    )}
                    {/* Glass sheen across the top of the icon */}
                    <span className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/30 via-white/0 to-transparent" aria-hidden />
                    {logo.img && (
                      // eslint-disable-next-line @next/next/no-img-element -- tiny decorative icon, no need for next/image
                      <img src={logo.img} alt="" className="size-full object-cover" style={{ transform: `scale(${logo.zoom ?? 1})` }} />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Frosted glass behind the headline: logos drifting behind it soften, edges fade out */}
          <div
            className="pointer-events-none absolute inset-0 backdrop-blur-[3px]"
            style={{
              opacity: "var(--fade)",
              background: "radial-gradient(ellipse 70% 65% at 50% 50%, rgba(255,255,255,0.14), rgba(255,255,255,0))",
              maskImage: "radial-gradient(ellipse 85% 80% at 50% 50%, #000 55%, transparent 100%)",
            }}
            aria-hidden
          />

          {/* Center of the circle once it closes */}
          <p
            className="absolute inset-0 flex items-center justify-center text-[40px] font-bold tracking-[-0.03em]"
            style={{ opacity: "var(--split)" }}
            aria-hidden
          >
            AI Kit
          </p>

          <div
            ref={intro}
            className="relative flex h-full flex-col items-center justify-center gap-7 px-6 pt-32 pb-20 text-center md:py-0"
            style={{ opacity: "var(--fade)" }}
          >
            <h1 className="text-[44px] leading-[1.18] font-bold tracking-[-0.03em] md:text-[76px]">
              코딩 몰라도 괜찮아요.
              <br />
              나만의 <span className="underline decoration-ok decoration-[0.08em] underline-offset-[0.12em]">AI Kit</span>을 연결하세요.
            </h1>
            <p className="max-w-[760px] text-lg leading-relaxed text-white/75 md:text-xl">
              질문 몇 개에 답하면 내 목적에 맞는 도구와 작업 방식을 골라요.
              <br className="hidden md:block" /> 문장 하나만 붙여 넣으면 연결 끝. 업데이트도 자동이에요.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <ButtonLink href="/start" className="!bg-white !text-accent-deep hover:!bg-accent-tint">
                나만의 AI Kit 만들기
              </ButtonLink>
              <ButtonLink href="#service" variant="ghost" className="!border-white/40 !bg-transparent !text-white hover:!bg-white/10">
                더 알아보기
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
