import Link from "next/link";
import type { ReactNode } from "react";
import { ButtonLink, Check, Logo } from "@/components/landing-ui";
import { PLANS, won } from "@/lib/quiz";

// Marketing pages (landing, /service, /why, /pricing) share this shell so the nav stays identical.
const NAV = [
  { href: "/service", label: "서비스 소개" },
  { href: "/why", label: "왜 MOADM" },
  { href: "/#how", label: "작동 방식" },
  { href: "/pricing", label: "가격" },
];

function NavLinks({ active, className }: { active?: string; className: string }) {
  return (
    <nav className={className} aria-label="주요 메뉴">
      {NAV.map((n) => (
        <Link
          key={n.href}
          href={n.href}
          aria-current={active === n.href ? "page" : undefined}
          className="shrink-0 hover:text-ink aria-[current=page]:font-bold aria-[current=page]:text-accent"
        >
          {n.label}
        </Link>
      ))}
    </nav>
  );
}

export function SiteShell({ active, children }: { active?: string; children: ReactNode }) {
  return (
    <main className="flex flex-1 flex-col bg-bg font-landing text-[#18181b]">
      <header className="flex items-center justify-between border-b border-line px-6 py-5 lg:px-[120px]">
        <Logo />
        <NavLinks active={active} className="hidden gap-10 text-[15px] font-medium text-mute md:flex" />
        <ButtonLink href="/start" variant="ghost" className="!px-5 !py-3 !text-[15px]">
          시작하기
        </ButtonLink>
      </header>
      <NavLinks
        active={active}
        className="flex gap-6 overflow-x-auto border-b border-line px-6 py-3 text-[15px] font-medium text-mute md:hidden"
      />
      {children}
      <footer className="mt-auto flex flex-wrap justify-between gap-4 border-t border-line px-6 py-8 text-[13px] text-dim lg:px-[120px]">
        <span className="font-mono">© 2026 MOADM</span>
        <span className="flex gap-4">
          <span>이용약관</span>
          <span>개인정보처리방침</span>
          <span>환불정책</span>
        </span>
      </footer>
    </main>
  );
}

export const Eyebrow = ({ children }: { children: string }) => (
  <p className="font-mono text-sm font-bold tracking-[0.1em]">{children}</p>
);

const PROBLEMS = [
  ["“뭘 설치해야 할지 모르겠어요”", "질문 5개에 답하면 내 목적·실력·스택에 맞는 조합을 바로 추천해요."],
  ["“AI가 자꾸 엉뚱한 코드를 짜요”", "검증된 스킬이 AI에게 규칙과 맥락을 줘서, 처음부터 제대로 만들어요."],
  ["“세팅하다 하루가 다 가요”", "결제 후 명령어 한 줄이면 키트 전체가 내 환경에 설치돼요."],
];

export function ProblemsSection() {
  return (
    <section className="flex flex-col gap-14 px-6 py-24 lg:px-[120px] lg:py-[120px]">
      <div className="flex flex-col gap-4">
        <Eyebrow>WHY MOADM</Eyebrow>
        <h1 className="text-3xl font-bold tracking-[-0.02em] md:text-[44px]">막히는 지점, 저희가 먼저 다 겪어봤어요</h1>
      </div>
      <div className="grid gap-6 md:grid-cols-3">
        {PROBLEMS.map(([q, a], i) => (
          <article key={q} className="flex flex-col gap-5 rounded-[20px] border border-line bg-surface px-8 py-9">
            <span className="font-mono text-[15px] font-bold text-accent">0{i + 1}</span>
            <h2 className="text-[22px] leading-snug font-bold">{q}</h2>
            <p className="leading-relaxed text-mute">{a}</p>
          </article>
        ))}
      </div>
      <div>
        <ButtonLink href="/start">30초 진단 시작하기 →</ButtonLink>
      </div>
    </section>
  );
}

const PLAN_CARDS = [
  { id: "starter", tagline: "첫 프로젝트를 만드는 입문자용", feats: ["맞춤 키트 1개", "기본 플러그인·스킬 15종", "설치 가이드 & 커뮤니티"] },
  { id: "pro", tagline: "계속 만들고 배포하는 바이브코더용", feats: ["맞춤 키트 무제한 전환", "전체 플러그인·스킬 40종+", "매주 신규 스킬 자동 업데이트", "막힐 때 1:1 디스코드 지원"] },
] as const;

export function PricingSection() {
  return (
    <section className="flex flex-1 flex-col items-center gap-14 bg-bg-alt px-6 py-24 lg:py-[120px]">
      <div className="flex flex-col items-center gap-4 text-center">
        <Eyebrow>PRICING</Eyebrow>
        <h1 className="text-3xl font-bold tracking-[-0.02em] md:text-[44px]">커피 두 잔 값으로 시작하세요</h1>
        <p className="text-[17px] text-mute">모든 플랜 7일 무료 · 위약금 없이 언제든 해지</p>
      </div>
      <div className="grid w-full max-w-[904px] gap-6 md:grid-cols-2">
        {PLAN_CARDS.map(({ id, tagline, feats }) => {
          const hot = id === "pro";
          return (
            <article
              key={id}
              className={`flex flex-col gap-6 rounded-3xl px-9 py-10 ${hot ? "border-2 border-accent bg-white" : "border border-line bg-surface"}`}
            >
              <div className="flex items-center gap-2.5">
                <h2 className="text-[22px] font-bold">{PLANS[id].name}</h2>
                {hot && <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-white">추천</span>}
              </div>
              <p className="flex items-baseline gap-1.5">
                <span className="font-mono text-[44px] font-bold">{won(PLANS[id].monthly)}</span>
                <span className="text-mute">/ 월</span>
              </p>
              <p className="text-[15px] text-mute">{tagline}</p>
              <ul className="flex flex-col gap-3 text-[15px]">
                {feats.map((f) => (
                  <li key={f} className="flex gap-2.5">
                    <Check />
                    {f}
                  </li>
                ))}
              </ul>
              <ButtonLink href="/start" variant={hot ? "primary" : "ghost"} className="mt-auto w-full">
                {hot ? "7일 무료로 시작하기" : "Starter로 시작"}
              </ButtonLink>
            </article>
          );
        })}
      </div>
    </section>
  );
}
