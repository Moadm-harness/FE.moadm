import { ButtonLink } from "@/components/landing-ui";
import { ServiceSections } from "@/components/service-sections";
import { Eyebrow, PricingSection, ProblemsSection, SiteShell } from "@/components/site";

const STEPS = [
  ["쓰는 AI 도구 고르기", "Claude, Codex, Gemini 등"],
  ["질문 몇 개 답하기", "목적 · 경험 · 고민"],
  ["연결 명령어 받기", "파일 없이 한 줄로 연결"],
];

// D-04, D-05, D-06. Per D-11 this content lives on the landing page only (no separate tab/page).
const SAFETY = [
  [
    "어떤 서버를 써야 할지 알려줘요",
    "DB나 배포 서비스는 저마다 장단점이 달라요. 예를 들어 Railway는 정보를 한눈에 보기 쉽고, AWS는 저렴하지만 설정이 어렵고 실수하면 비싸요. AI가 이런 실제 정보를 보고 골라줘요.",
  ],
  [
    "AI가 서버를 망가뜨리지 못하게 막아요",
    "AI는 서버 상태를 볼 수만 있어요. 서비스를 멈추거나 지우는 위험한 명령은 실행되기 전에 차단해요.",
  ],
  [
    "API 키는 암호화해서 보관해요",
    "AI 도구에 넣어야 하는 비밀 키를 그대로 두지 않아요. 암호화해서 보관하고, AI가 필요할 때만 꺼내 써요.",
  ],
];

export default function Home() {
  return (
    <SiteShell>
      {/* Hero */}
      <section className="flex flex-col items-center gap-7 px-6 pt-20 pb-24 text-center lg:pt-[110px] lg:pb-[120px]">
        <p className="flex items-center gap-2.5 border border-line bg-surface py-2 pr-4 pl-2 text-sm font-medium text-mute">
          <span className="bg-accent px-2.5 py-0.5 text-xs font-bold text-white">NEW</span>
          Claude · Codex · Gemini 등 쓰는 AI 도구에 바로 연결돼요
        </p>
        <h1 className="text-[44px] leading-[1.18] font-bold tracking-[-0.03em] md:text-[76px]">
          코딩 몰라도 괜찮아요.
          <br />
          나만의 <span className="underline decoration-accent decoration-[0.08em] underline-offset-[0.12em]">AI Kit</span>을
          연결하세요.
        </h1>
        <p className="max-w-[760px] text-lg leading-relaxed text-mute md:text-xl">
          AI가 일을 더 잘하게 돕는 도구와 작업 방식을 질문 몇 개로 골라 드려요.
          <br className="hidden md:block" /> 파일을 받을 필요 없이, 명령어 한 줄이면 연결과 업데이트가 끝나요.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <ButtonLink href="/start">나만의 AI Kit 만들기 →</ButtonLink>
          <ButtonLink href="#service" variant="ghost">
            서비스 둘러보기
          </ButtonLink>
        </div>
        <p className="text-sm text-dim">7일 무료 체험 · 언제든 해지 · 연결 명령어 한 줄</p>
      </section>

      {/* 서비스 소개 (#service) and 왜 Moadm (#why): one page, reached by scrolling or from the header. */}
      <ServiceSections />
      <ProblemsSection />

      {/* How */}
      <section id="how" className="flex flex-col gap-10 border-t border-line px-6 py-24 lg:px-[120px] lg:py-[120px]">
        <h2 className="text-3xl font-bold tracking-[-0.02em] md:text-4xl">고르고, 답하고, 한 줄로 연결</h2>
        <ol className="grid items-center gap-4 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="contents">
              <div className="flex items-center gap-4 border border-line bg-surface p-6">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent font-bold text-white">
                  {i + 1}
                </span>
                <div>
                  <p className="text-lg font-bold">{t}</p>
                  <p className="text-sm text-mute">{d}</p>
                </div>
              </div>
              {i < STEPS.length - 1 && (
                <span className="hidden text-2xl text-dim md:block" aria-hidden>
                  →
                </span>
              )}
            </li>
          ))}
        </ol>
      </section>

      {/* Safety: infra data, safe infra access, key vault */}
      <section className="flex flex-col gap-14 bg-bg-alt px-6 py-24 lg:px-[120px] lg:py-[120px]">
        <div className="flex max-w-[760px] flex-col gap-4">
          <Eyebrow>안전</Eyebrow>
          <h2 className="text-3xl font-bold tracking-[-0.02em] md:text-[44px]">서버와 비밀 키는 Moadm이 지켜요</h2>
          <p className="text-[17px] leading-relaxed text-mute">
            처음 만드는 서비스일수록 서버 선택과 보안에서 큰 실수가 나요. AI Kit이 그 부분을 대신 챙겨요.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {SAFETY.map(([t, d]) => (
            <article key={t} className="flex flex-col gap-4 border border-line bg-white px-8 py-9">
              <h3 className="text-[21px] leading-snug font-bold">{t}</h3>
              <p className="leading-relaxed text-mute">{d}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Presets (D-03): selling details are not decided yet */}
      <section className="px-6 py-16 lg:px-[120px]">
        <div className="flex flex-col items-start justify-between gap-6 border border-line bg-surface px-8 py-8 md:flex-row md:items-center">
          <div className="flex flex-col gap-2">
            <p className="text-xl font-bold">다른 사람이 만든 AI Kit도 고를 수 있어요</p>
            <p className="text-mute">잘 만드는 사람이 올린 AI Kit을 골라 바로 연결해요. 곧 열려요.</p>
          </div>
          <span className="bg-surface-2 px-3 py-1 text-sm font-bold text-mute">준비 중</span>
        </div>
      </section>

      <PricingSection />

      {/* Final CTA */}
      <section className="flex flex-col items-center gap-7 px-6 py-24 text-center lg:py-[120px]">
        <h2 className="text-4xl font-bold tracking-[-0.03em] md:text-[56px]">오늘 밤, 첫 서비스를 배포해보세요</h2>
        <p className="text-lg text-mute md:text-[19px]">질문 몇 개면 충분해요. 나머지는 AI Kit이 합니다.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <ButtonLink href="/start">나만의 AI Kit 만들기 →</ButtonLink>
        </div>
      </section>
    </SiteShell>
  );
}
