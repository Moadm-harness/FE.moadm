import type { ReactNode } from "react";

const PARTS = [
  ["도구", "AI가 할 수 있는 일이 늘어나요", "DB 연결, 배포, 디자인 파일 읽기처럼 사람이 하던 일을 AI가 직접 해요."],
  ["작업 방식", "AI가 정해진 순서대로 일해요", "계획을 먼저 보여주고, 만든 뒤에는 스스로 검사해요. 엉뚱한 결과가 줄어들어요."],
  ["AI Kit", "둘을 내 목적에 맞게 묶었어요", "필요한 도구와 작업 방식만 골라 한 번에 연결해요. 업데이트도 자동이에요."],
];

const WITHOUT = [
  "어디서 본 듯한 화면",
  "예약 버튼을 누르면 에러가 나요",
  "모바일에서 화면이 깨져요",
  "내 컴퓨터에서만 열려서 공유할 수 없어요",
];

const WITH = [
  ["가게 분위기에 맞는 디자인", "화면 품질"],
  ["만들기 전에 계획부터 보여줘요", "계획 먼저"],
  ["스스로 검사해서 에러를 고쳐요", "스스로 리뷰"],
  ["링크를 받아 바로 공유할 수 있어요", "서비스 연결"],
];

function BrowserFrame({ url, children }: { url: string; children: ReactNode }) {
  return (
    <div className="overflow-hidden border border-line bg-white" aria-hidden>
      <div className="flex items-center gap-2 border-b border-line bg-surface-2 px-4 py-3">
        {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
          <span key={c} className="size-2.5 rounded-full" style={{ background: c }} />
        ))}
        <span className="ml-2 flex-1 truncate bg-white px-3 py-1 font-mono text-xs text-dim">{url}</span>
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
      <div className="absolute inset-x-4 bottom-4 border border-[#f5a3a3] bg-[#fdecec] px-3 py-2 font-mono text-[11px] leading-relaxed text-[#b42318]">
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
      <div className="mx-6 h-24" style={{ background: "#d9c7ae" }} />
      <div className="flex flex-col gap-3 px-6 pt-5">
        <p className="text-xl font-bold">오늘 오후, 창가 자리 비어 있어요</p>
        <div className="flex gap-2 text-sm">
          {["1시", "3시", "5시"].map((t) => (
            <span
              key={t}
              className={` border px-3 py-1.5 ${t === "3시" ? "border-[#2b2620] bg-[#2b2620] text-white" : "border-[#e2dbd0] bg-white"}`}
            >
              {t}
            </span>
          ))}
          <span className=" border border-[#e2dbd0] bg-white px-3 py-1.5">2명</span>
        </div>
        <div className="flex items-center gap-3">
          <span className=" bg-[#2b2620] px-5 py-2 text-sm font-bold text-white">예약하기</span>
          <span className="text-xs text-accent">✓ 3시 2명 예약 가능</span>
        </div>
      </div>
    </div>
  );
}

function Column({ label, tone, children }: { label: string; tone: "bad" | "good"; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-5">
      <p className={`w-fit px-3 py-1 text-sm font-bold ${tone === "good" ? "bg-accent text-white" : "bg-surface-2 text-mute"}`}>
        {label}
      </p>
      {children}
    </div>
  );
}

// Chapter "서비스 소개" (#service): what an AI Kit is, plus the before/after comparison.
export function ServiceContent() {
  return (
    <>
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-5">
          <h3 className="text-3xl leading-tight font-bold tracking-[-0.02em] md:text-[40px]">
            쓰던 AI 도구 그대로,
            <br />
            결과만 달라져요
          </h3>
          <p className="max-w-[640px] text-lg leading-relaxed text-mute">
            Claude, Codex, Gemini 같은 AI 도구는 그대로 쓰세요. Moadm이 필요한 도구와 작업 방식을 더해서, 같은 요청에도 더 나은 결과가 나오게 해요.
          </p>
        </div>
        <dl className="flex flex-col border-t border-line">
          {PARTS.map(([name, line, desc]) => (
            <div key={name} className="grid gap-2 border-b border-line py-7 sm:grid-cols-[140px_1fr]">
              <dt className="text-[22px] font-bold text-accent">{name}</dt>
              <dd className="flex flex-col gap-1.5">
                <span className="text-[17px] font-bold">{line}</span>
                <span className="leading-relaxed text-mute">{desc}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Before / after */}
      <div className="flex flex-col gap-10">
        <div className="flex flex-col gap-5">
          <h3 className="text-3xl font-bold tracking-[-0.02em] md:text-[40px]">같은 요청, 다른 결과</h3>
          <p className="flex w-fit items-center gap-3 border border-line bg-white px-5 py-3 text-[17px]">
            <span className="font-mono text-sm text-dim">요청</span>
            “동네 카페 예약 사이트 만들어줘”
          </p>
        </div>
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
                <span className=" bg-accent-tint px-2 py-0.5 text-xs font-bold text-accent">{skill}</span>
              </li>
            ))}
          </ul>
        </Column>
        <p className="text-sm text-dim">이해를 돕기 위한 예시 화면이에요. 실제 결과는 요청 내용에 따라 달라요.</p>
      </div>
    </>
  );
}
