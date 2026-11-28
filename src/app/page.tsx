import { ButtonLink } from "@/components/landing-ui";
import { SiteShell } from "@/components/site";

// shortcut: marketing numbers are placeholders from the Figma mock; replace with real figures before launch.
const STATS = [
  ["40+", "엄선된 플러그인·스킬"],
  ["3분", "평균 세팅 시간"],
  ["매주", "신규 스킬 업데이트"],
  ["2,400+", "함께하는 바이브코더"],
];

const STEPS = [
  ["질문 5개 답하기", "목적 · 경험 · 고민 · 스택 · 환경"],
  ["맞춤 키트 확인", "추천 구성 미리보기"],
  ["결제 후 한 줄 설치", "7일 무료로 시작"],
];

export default function Home() {
  return (
    <SiteShell>
      {/* Hero */}
      <section className="flex flex-col items-center gap-7 px-6 pt-20 pb-24 text-center lg:pt-[110px] lg:pb-[120px]">
        <p className="flex items-center gap-2.5 rounded-full border border-line bg-surface py-2 pr-4 pl-2 text-sm font-medium text-mute">
          <span className="rounded-full bg-accent px-2.5 py-0.5 font-mono text-xs font-bold text-white">NEW</span>
          Claude Code · Cursor에 바로 연결되는 하네스
        </p>
        <h1 className="text-[44px] leading-[1.18] font-black tracking-[-0.03em] md:text-[76px]">
          코딩 몰라도 괜찮아요.
          <br />
          AI에 <span className="underline decoration-accent decoration-[0.08em] underline-offset-[0.12em]">하네스</span>만 채우세요.
        </h1>
        <p className="max-w-[760px] text-lg leading-relaxed text-mute md:text-xl">
          검증된 플러그인·스킬 40여 개를 내 목적과 스택에 맞게 골라 한 번에 설치.
          <br className="hidden md:block" /> 프롬프트 고민 없이, 오늘 바로 만들기 시작하세요.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <ButtonLink href="/start">30초 진단 시작하기 →</ButtonLink>
          <ButtonLink href="/why" variant="ghost">
            왜 MOADM인가요?
          </ButtonLink>
        </div>
        <p className="text-sm text-dim">7일 무료 체험 · 언제든 해지 · 설치 명령어 한 줄</p>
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

      {/* How */}
      <section id="how" className="flex scroll-mt-4 flex-col gap-10 px-6 py-24 lg:px-[120px] lg:py-[120px]">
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

      {/* Final CTA */}
      <section className="flex flex-col items-center gap-7 bg-bg-alt px-6 py-24 text-center lg:py-[120px]">
        <h2 className="text-4xl font-black tracking-[-0.03em] md:text-[56px]">오늘 밤, 첫 서비스를 배포해보세요</h2>
        <p className="text-lg text-mute md:text-[19px]">질문 5개면 충분해요. 나머지는 하네스가 합니다.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <ButtonLink href="/start">30초 진단 시작하기 →</ButtonLink>
          <ButtonLink href="/pricing" variant="ghost">
            가격 보기
          </ButtonLink>
        </div>
      </section>
    </SiteShell>
  );
}
