import type { ReactNode } from "react";
import { ButtonLink, Check, Logo } from "@/components/landing-ui";
import { AccountLinks } from "@/components/account-links";
import { NavLinks } from "@/components/nav-links";
import { FloatingHeader } from "@/components/floating-header";
import { PLANS, won } from "@/lib/quiz";


export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <main className="flex flex-1 flex-col bg-bg font-landing text-[#18181b]">
      {/* Fixed to the top while scrolling; the mobile nav row sticks with it. */}
      <FloatingHeader>
        <header className="flex items-center justify-between px-6 py-5 transition-[padding] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none lg:px-[120px] md:group-data-[scrolled=true]:px-6 md:group-data-[scrolled=true]:py-3">
          <Logo />
          <NavLinks className="hidden gap-7 text-[15px] font-medium text-mute md:flex lg:gap-10" />
          <AccountLinks />
        </header>
        <NavLinks className="flex gap-6 overflow-x-auto border-t border-line px-6 py-3 text-[15px] font-medium text-mute md:hidden" />
      </FloatingHeader>
      {children}
      <footer className="mt-auto flex flex-wrap justify-between gap-4 border-t border-line px-6 py-8 text-[13px] text-dim lg:px-[120px]">
        <span>© 2026 Moadm</span>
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
  <p className="text-sm font-semibold text-accent">{children}</p>
);

const PROBLEMS = [
  ["AI 도구 설정을 어떻게 하는지 모르겠어요", "쓰는 도구와 목적만 고르면 필요한 설정은 Moadm이 해요."],
  ["AI가 엉뚱한 코드를 만들어요", "AI Kit이 일하는 순서와 규칙을 알려줘서 결과가 안정적이에요."],
  ["AI가 뭔가 망가뜨릴까 봐 걱정돼요", "파일 삭제나 서버 중지 같은 위험한 작업은 미리 막혀 있어요."],
];

// Chapter "왜 Moadm" (#why)
export function WhyContent() {
  return (
    <div className="flex flex-col gap-8">
      <h3 className="text-3xl font-bold tracking-[-0.02em] md:text-[40px]">이런 고민이 있었다면</h3>
      <ul className="flex flex-col border-t border-line">
        {PROBLEMS.map(([q, a]) => (
          <li key={q} className="flex flex-col gap-3 border-b border-line py-9">
            <p className="text-[22px] leading-snug font-bold md:text-[26px]">“{q}”</p>
            <p className="text-[17px] leading-relaxed text-mute">{a}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

const PLAN_CARDS = [
  { id: "starter", tagline: "처음 하나 만들어 보는 분", feats: ["AI Kit 1개", "연결 가이드", "커뮤니티 질문방"] },
  { id: "pro", tagline: "여러 개 만들고 계속 운영하는 분", feats: ["AI Kit 무제한", "새 기능 자동 업데이트", "1:1 디스코드 문의"] },
] as const;

// Chapter "가격" (#pricing)
export function PricingContent() {
  return (
    <div className="flex flex-col gap-10">
      <h3 className="text-3xl font-bold tracking-[-0.02em] md:text-[40px]">필요한 만큼 고르세요</h3>
      <div className="grid gap-6 xl:grid-cols-2">
        {PLAN_CARDS.map(({ id, tagline, feats }) => {
          const hot = id === "pro";
          return (
            <article
              key={id}
              className={`flex flex-col gap-6 px-9 py-10 ${hot ? "border-2 border-accent bg-white" : "border border-line bg-surface"}`}
            >
              <div className="flex items-center gap-2.5">
                <h3 className="text-[22px] font-bold">{PLANS[id].name}</h3>
                {hot && <span className="bg-accent px-2.5 py-1 text-xs font-bold text-white">추천</span>}
              </div>
              <p className="flex items-baseline gap-1.5">
                <span className="text-[44px] font-bold">{won(PLANS[id].monthly)}</span>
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
              <ButtonLink href={`/start?plan=${id}`} variant={hot ? "primary" : "ghost"} className="mt-auto w-full">
                {hot ? "7일 무료로 시작하기" : "Starter 시작하기"}
              </ButtonLink>
            </article>
          );
        })}
      </div>
      <div className="flex flex-col items-start justify-between gap-5 border border-line px-8 py-7 sm:flex-row sm:items-center">
        <div className="flex flex-col gap-1.5">
          <p className="text-lg font-bold">미리 구성된 AI Kit도 있어요</p>
          <p className="text-mute">목적별로 만들어 둔 AI Kit을 골라 바로 쓸 수 있어요.</p>
        </div>
        <ButtonLink href="/kits" variant="ghost" className="shrink-0">
          AI Kit 둘러보기
        </ButtonLink>
      </div>
    </div>
  );
}
