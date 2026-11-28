import { ButtonLink, Check, Logo } from "@/components/ui";
import { PLANS, won } from "@/lib/quiz";

const NAV = [
  { href: "#problems", label: "구성" },
  { href: "#how", label: "작동 방식" },
  { href: "#pricing", label: "가격" },
];

// shortcut: marketing numbers are placeholders from the Figma mock; replace with real figures before launch.
const STATS = [
  ["40+", "엄선된 플러그인·스킬"],
  ["3분", "평균 세팅 시간"],
  ["매주", "신규 스킬 업데이트"],
  ["2,400+", "함께하는 바이브코더"],
];

const PROBLEMS = [
  ["“뭘 설치해야 할지 모르겠어요”", "질문 5개에 답하면 내 목적·실력·스택에 맞는 조합을 바로 추천해요."],
  ["“AI가 자꾸 엉뚱한 코드를 짜요”", "검증된 스킬이 AI에게 규칙과 맥락을 줘서, 처음부터 제대로 만들어요."],
  ["“세팅하다 하루가 다 가요”", "결제 후 명령어 한 줄이면 키트 전체가 내 환경에 설치돼요."],
];

const STEPS = [
  ["질문 5개 답하기", "목적 · 경험 · 고민 · 스택 · 환경"],
  ["맞춤 키트 확인", "추천 구성 미리보기"],
  ["결제 후 한 줄 설치", "7일 무료로 시작"],
];

const PLAN_CARDS = [
  { id: "starter", tagline: "첫 프로젝트를 만드는 입문자용", feats: ["맞춤 키트 1개", "기본 플러그인·스킬 15종", "설치 가이드 & 커뮤니티"] },
  { id: "pro", tagline: "계속 만들고 배포하는 바이브코더용", feats: ["맞춤 키트 무제한 전환", "전체 플러그인·스킬 40종+", "매주 신규 스킬 자동 업데이트", "막힐 때 1:1 디스코드 지원"] },
] as const;

const TERMINAL: [string, "cmd" | "ok" | "ai" | "gap"][] = [
  ["$ moadm install --kit webapp-starter", "cmd"],
  ["✓ nextjs-starter        스킬 설치됨", "ok"],
  ["✓ supabase-auth         스킬 설치됨", "ok"],
  ["✓ design-taste          플러그인 설치됨", "ok"],
  ["✓ deploy-checklist      스킬 설치됨", "ok"],
  ["", "gap"],
  ["› Claude: 준비 완료! 어떤 서비스를 만들어 볼까요?", "ai"],
];

const Eyebrow = ({ children }: { children: string }) => (
  <p className="font-mono text-sm font-bold tracking-[0.1em]">{children}</p>
);

export default function Home() {
  return (
    <main className="flex flex-col">
      <header className="flex items-center justify-between border-b border-line px-6 py-5 lg:px-[120px]">
        <Logo />
        <nav className="hidden gap-10 text-[15px] font-medium text-mute md:flex">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className="hover:text-ink">
              {n.label}
            </a>
          ))}
        </nav>
        <ButtonLink href="/start" variant="ghost" className="!px-5 !py-3 !text-[15px]">
          시작하기
        </ButtonLink>
      </header>

      {/* Hero */}
      <section className="flex flex-col items-center gap-7 px-6 pt-20 pb-16 text-center lg:pt-[110px]">
        <p className="flex items-center gap-2.5 rounded-full border border-line bg-surface py-2 pr-4 pl-2 text-sm font-medium text-mute">
          <span className="rounded-full bg-accent px-2.5 py-0.5 font-mono text-xs font-bold text-white">NEW</span>
          Claude Code · Cursor에 바로 연결되는 하네스
        </p>
        <h1 className="text-[44px] leading-[1.18] font-black tracking-[-0.03em] md:text-[76px]">
          코딩 몰라도 괜찮아요.
          <br />
          AI에 <span className="underline decoration-[0.08em] underline-offset-[0.12em]">하네스</span>만 채우세요.
        </h1>
        <p className="max-w-[760px] text-lg leading-relaxed text-mute md:text-xl">
          검증된 플러그인·스킬 40여 개를 내 목적과 스택에 맞게 골라 한 번에 설치.
          <br className="hidden md:block" /> 프롬프트 고민 없이, 오늘 바로 만들기 시작하세요.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <ButtonLink href="/start">30초 진단 시작하기 →</ButtonLink>
          <ButtonLink href="#problems" variant="ghost">
            구성 먼저 보기
          </ButtonLink>
        </div>
        <p className="text-sm text-dim">7일 무료 체험 · 언제든 해지 · 설치 명령어 한 줄</p>
      </section>

      {/* Terminal mock */}
      <section className="px-6 pb-24" aria-label="설치 예시">
        <div className="mx-auto max-w-[960px] overflow-hidden rounded-2xl bg-term text-left shadow-[0_24px_60px_rgba(0,0,0,0.18)]">
          <div className="flex items-center gap-2 bg-term-bar px-5 py-4">
            {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
              <span key={c} className="size-3 rounded-full" style={{ background: c }} />
            ))}
            <span className="ml-1 font-mono text-[13px] text-dim">~/my-first-app — claude</span>
          </div>
          <pre className="flex flex-col gap-3.5 overflow-x-auto px-8 pt-7 pb-8 font-mono text-sm md:text-[17px]">
            {TERMINAL.map(([line, kind], i) => (
              <span
                key={i}
                className={kind === "ok" ? "text-white" : kind === "ai" ? "text-violet" : "text-zinc-100"}
              >
                {line || " "}
              </span>
            ))}
          </pre>
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 gap-8 border-y border-line px-6 py-14 md:grid-cols-4 lg:px-[120px]">
        {STATS.map(([n, l]) => (
          <div key={l} className="flex flex-col gap-1.5">
            <span className="font-mono text-4xl font-bold md:text-[44px]">{n}</span>
            <span className="text-[15px] text-mute">{l}</span>
          </div>
        ))}
      </section>

      {/* Problems */}
      <section id="problems" className="flex scroll-mt-4 flex-col gap-14 px-6 py-24 lg:px-[120px] lg:py-[120px]">
        <div className="flex flex-col gap-4">
          <Eyebrow>WHY MOADM</Eyebrow>
          <h2 className="text-3xl font-bold tracking-[-0.02em] md:text-[44px]">막히는 지점, 저희가 먼저 다 겪어봤어요</h2>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {PROBLEMS.map(([q, a], i) => (
            <article key={q} className="flex flex-col gap-5 rounded-[20px] border border-line bg-surface px-8 py-9">
              <span className="font-mono text-[15px] font-bold">0{i + 1}</span>
              <h3 className="text-[22px] leading-snug font-bold">{q}</h3>
              <p className="leading-relaxed text-mute">{a}</p>
            </article>
          ))}
        </div>
      </section>

      {/* How */}
      <section id="how" className="flex scroll-mt-4 flex-col gap-10 px-6 pb-24 lg:px-[120px] lg:pb-[120px]">
        <h2 className="text-3xl font-bold tracking-[-0.02em] md:text-4xl">결제까지 1분, 설치까지 한 줄</h2>
        <ol className="grid items-center gap-4 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="contents">
              <div className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-6">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent font-mono font-bold text-white">
                  {i + 1}
                </span>
                <div>
                  <p className="text-lg font-bold">{t}</p>
                  <p className="text-sm text-mute">{d}</p>
                </div>
              </div>
              {i < STEPS.length - 1 && (
                <span className="hidden font-mono text-2xl text-dim md:block" aria-hidden>
                  →
                </span>
              )}
            </li>
          ))}
        </ol>
      </section>

      {/* Pricing */}
      <section id="pricing" className="flex scroll-mt-4 flex-col items-center gap-14 bg-bg-alt px-6 py-24 lg:py-[120px]">
        <div className="flex flex-col items-center gap-4 text-center">
          <Eyebrow>PRICING</Eyebrow>
          <h2 className="text-3xl font-bold tracking-[-0.02em] md:text-[44px]">커피 두 잔 값으로 시작하세요</h2>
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
                  <h3 className="text-[22px] font-bold">{PLANS[id].name}</h3>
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

      {/* Final CTA */}
      <section className="flex flex-col items-center gap-7 px-6 py-24 text-center lg:py-[120px]">
        <h2 className="text-4xl font-black tracking-[-0.03em] md:text-[56px]">오늘 밤, 첫 서비스를 배포해보세요</h2>
        <p className="text-lg text-mute md:text-[19px]">질문 5개면 충분해요. 나머지는 하네스가 합니다.</p>
        <ButtonLink href="/start">30초 진단 시작하기 →</ButtonLink>
      </section>

      <footer className="flex flex-wrap justify-between gap-4 border-t border-line px-6 py-8 text-[13px] text-dim lg:px-[120px]">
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
