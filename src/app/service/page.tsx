import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/landing-ui";
import { Eyebrow, SiteShell } from "@/components/site";

export const metadata: Metadata = { title: "서비스 소개 — Moadm" };

const PARTS = [
  ["도구", "AI가 할 수 있는 일을 늘려줘요.", "DB 연결, 배포, 디자인 파일 읽기 같은 일을 AI가 직접 할 수 있게 돼요."],
  ["작업 방식", "AI에게 일하는 순서와 규칙을 알려줘요.", "계획부터 보여주고, 만든 것을 다시 검사해서 엉뚱한 결과를 덜 만들어요."],
  ["AI Kit", "둘을 내 목적에 맞게 묶어 드려요.", "질문 몇 개로 고른 조합을 명령어 한 줄로 연결해요. 파일은 받지 않아도 되고 업데이트도 자동이에요."],
];

const WITHOUT = [
  "어디서 본 듯한 보라색 그라데이션 화면",
  "예약 버튼을 누르면 에러가 나요",
  "모바일에서 레이아웃이 깨져요",
  "내 컴퓨터에서만 열리고 공유할 링크가 없어요",
];

const WITH = [
  ["가게 분위기에 맞춘 깔끔한 디자인", "화면 품질"],
  ["만들기 전에 계획부터 보여줘요", "계획 먼저"],
  ["만든 것을 다시 검사해서 에러를 잡아요", "스스로 리뷰"],
  ["배포 링크까지 받아서 바로 공유해요", "서비스 연결"],
];

function BrowserFrame({ url, children }: { url: string; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white" aria-hidden>
      <div className="flex items-center gap-2 border-b border-line bg-surface-2 px-4 py-3">
        {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
          <span key={c} className="size-2.5 rounded-full" style={{ background: c }} />
        ))}
        <span className="ml-2 flex-1 truncate rounded-md bg-white px-3 py-1 font-mono text-xs text-dim">{url}</span>
      </div>
      <div className="h-[380px] overflow-hidden">{children}</div>
    </div>
  );
}

// Deliberately generic "first try" output: default serif, stock gradient, broken form, runtime error.
function GenericResult() {
  return (
    <div className="relative h-full font-serif text-[#222]">
      <div
        className="flex flex-col items-center gap-3 px-6 py-10 text-center text-white"
        style={{ background: "linear-gradient(135deg,#7f5af0,#2cb1ff)" }}
      >
        <p className="text-2xl font-bold">Welcome to Cafe Booking!!</p>
        <p className="text-sm opacity-90">The best cafe booking platform in the world.</p>
        <span className="rounded-full px-6 py-2 text-sm font-bold shadow-lg" style={{ background: "linear-gradient(90deg,#ff6ec4,#7873f5)" }}>
          Get Started →
        </span>
      </div>
      <div className="flex flex-col gap-2 px-6 py-5 text-sm">
        <p className="font-bold">Book a table</p>
        <div className="flex gap-2">
          <span className="w-44 border border-[#999] px-2 py-1 text-[#999]">Name</span>
          <span className="w-20 border border-[#999] px-2 py-1 text-[#999]">Date</span>
        </div>
        <span className="w-28 border border-[#999] px-2 py-1 text-[#999]">Time</span>
        <span className="w-fit bg-[#ddd] px-3 py-1">Submit</span>
      </div>
      <div className="absolute inset-x-4 bottom-4 rounded-md border border-[#f5a3a3] bg-[#fdecec] px-3 py-2 font-mono text-[11px] leading-relaxed text-[#b42318]">
        Unhandled Runtime Error
        <br />
        TypeError: Cannot read properties of undefined (reading &apos;map&apos;)
      </div>
    </div>
  );
}

function MoadmResult() {
  return (
    <div className="flex h-full flex-col bg-[#fbfaf7] text-[#2b2620]">
      <div className="flex items-center justify-between px-6 py-4">
        <span className="font-bold">카페 소담</span>
        <span className="text-xs text-[#7a7064]">메뉴 · 오시는 길 · 로그인</span>
      </div>
      <div className="mx-6 h-24 rounded-xl" style={{ background: "#d9c7ae" }} />
      <div className="flex flex-col gap-3 px-6 pt-5">
        <p className="text-xl font-bold">오늘 오후, 창가 자리 비어 있어요</p>
        <div className="flex gap-2 text-sm">
          {["1시", "3시", "5시"].map((t) => (
            <span
              key={t}
              className={`rounded-lg border px-3 py-1.5 ${t === "3시" ? "border-[#2b2620] bg-[#2b2620] text-white" : "border-[#e2dbd0] bg-white"}`}
            >
              {t}
            </span>
          ))}
          <span className="rounded-lg border border-[#e2dbd0] bg-white px-3 py-1.5">2명</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-[#2b2620] px-5 py-2 text-sm font-bold text-white">예약하기</span>
          <span className="text-xs text-accent">✓ 3시 2명 예약 가능</span>
        </div>
      </div>
    </div>
  );
}

function Column({ label, tone, children }: { label: string; tone: "bad" | "good"; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-5">
      <p className={`w-fit rounded-full px-3 py-1 text-sm font-bold ${tone === "good" ? "bg-accent text-white" : "bg-surface-2 text-mute"}`}>
        {label}
      </p>
      {children}
    </div>
  );
}

export default function ServicePage() {
  return (
    <SiteShell active="/service">
      {/* Intro */}
      <section className="flex flex-col gap-14 px-6 py-24 lg:px-[120px] lg:py-[120px]">
        <div className="flex max-w-[760px] flex-col gap-5">
          <Eyebrow>SERVICE</Eyebrow>
          <h1 className="text-3xl leading-tight font-bold tracking-[-0.02em] md:text-[44px]">
            Moadm은 내 AI 도구에
            <br />
            딱 맞는 AI Kit을 연결해 줘요
          </h1>
          <p className="text-lg leading-relaxed text-mute">
            Claude, Codex, Gemini처럼 지금 쓰는 AI 도구는 그대로 두고, 코딩을 몰라도 필요한 도구와 작업 방식만 골라서 연결해 드려요. 같은 AI라도 무엇을 연결했느냐에 따라 결과물이 달라져요.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {PARTS.map(([name, line, desc]) => (
            <article key={name} className="flex flex-col gap-3 rounded-[20px] border border-line bg-surface px-8 py-9">
              <h2 className="text-[22px] font-bold text-accent">{name}</h2>
              <p className="text-[17px] font-bold">{line}</p>
              <p className="leading-relaxed text-mute">{desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Before / after */}
      <section className="flex flex-col gap-12 bg-bg-alt px-6 py-24 lg:px-[120px] lg:py-[120px]">
        <div className="flex flex-col gap-5">
          <Eyebrow>BEFORE / AFTER</Eyebrow>
          <h2 className="text-3xl font-bold tracking-[-0.02em] md:text-[44px]">같은 요청, 다른 결과</h2>
          <p className="flex w-fit items-center gap-3 rounded-2xl border border-line bg-white px-5 py-3 text-[17px]">
            <span className="font-mono text-sm text-dim">요청</span>
            “동네 카페 예약 사이트 만들어줘”
          </p>
        </div>

        <div className="grid gap-10 lg:grid-cols-2">
          <Column label="AI만 쓸 때" tone="bad">
            <BrowserFrame url="localhost:3000">
              <GenericResult />
            </BrowserFrame>
            <ul className="flex flex-col gap-3 text-[15px] text-mute">
              {WITHOUT.map((t) => (
                <li key={t} className="flex gap-2.5">
                  <span className="font-mono font-bold text-[#b42318]" aria-hidden>
                    ✕
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </Column>

          <Column label="AI Kit을 연결했을 때" tone="good">
            <BrowserFrame url="cafe-sodam.vercel.app">
              <MoadmResult />
            </BrowserFrame>
            <ul className="flex flex-col gap-3 text-[15px]">
              {WITH.map(([t, skill]) => (
                <li key={t} className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span className="font-mono font-bold text-accent" aria-hidden>
                    ✓
                  </span>
                  {t}
                  <span className="rounded-md bg-accent-tint px-2 py-0.5 text-xs font-bold text-accent">{skill}</span>
                </li>
              ))}
            </ul>
          </Column>
        </div>
        <p className="text-sm text-dim">화면은 이해를 돕기 위한 예시예요. 실제 결과는 요청과 환경에 따라 달라져요.</p>
      </section>

      <section className="flex flex-col items-center gap-7 px-6 py-24 text-center lg:py-[120px]">
        <h2 className="text-3xl font-black tracking-[-0.03em] md:text-[48px]">내 프로젝트엔 어떤 AI Kit이 맞을까요?</h2>
        <ButtonLink href="/start">나만의 AI Kit 만들기 →</ButtonLink>
      </section>
    </SiteShell>
  );
}
