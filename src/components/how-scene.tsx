import { connectPrompt, recommendKit } from "@/lib/quiz";

const TOOLS = ["Claude", "Codex", "Gemini", "Cursor"];
const GOALS = ["웹사이트", "웹 서비스", "업무 자동화"];
// A sample kit, so the step shows real pieces from the recommender.
const SAMPLE = recommendKit({ tool: "claude", goal: "website", screen: "clean", level: "none", pain: "deploy" }).items.slice(0, 5);

const STEPS = [
  {
    title: "AI 도구 고르기",
    desc: "Claude, Codex, Gemini 등 지금 쓰는 도구를 골라요.",
    demo: (
      <div className="flex flex-col gap-4">
        <p className="text-sm font-semibold text-mute">어떤 AI 도구를 쓰세요?</p>
        <div className="grid grid-cols-2 gap-3">
          {TOOLS.map((t, i) => (
            <div
              key={t}
              className={`border bg-white px-5 py-4 text-lg font-bold ${i === 0 ? "border-accent bg-accent-tint text-accent ring-1 ring-accent ring-inset" : "border-line text-ink"}`}
            >
              {t}
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    title: "질문에 답하기",
    desc: "무엇을 만들지, 어디서 막히는지 답하면 필요한 조각이 AI Kit에 담겨요.",
    demo: (
      <div className="flex flex-col gap-4">
        <p className="text-sm font-semibold text-mute">무엇을 만들고 싶으세요?</p>
        <div className="flex flex-wrap gap-2">
          {GOALS.map((g, i) => (
            <span key={g} className={`border px-4 py-2 text-[15px] font-medium ${i === 0 ? "border-accent bg-accent-tint text-accent" : "border-line bg-white text-mute"}`}>
              {g}
            </span>
          ))}
        </div>
        <div className="flex flex-col gap-3 border border-dashed border-accent/50 bg-white p-5">
          <p className="text-sm font-semibold text-accent">AI Kit에 담긴 조각</p>
          <ul className="flex flex-wrap gap-2">
            {SAMPLE.map((it) => (
              <li key={it.name} className="bg-surface-2 px-3 py-1.5 text-sm font-medium">
                {it.name}
              </li>
            ))}
          </ul>
        </div>
      </div>
    ),
  },
  {
    title: "연결 문장 붙여 넣기",
    desc: "받은 문장을 쓰는 AI 도구에 붙여 넣으면 끝이에요. 설치할 파일은 없어요.",
    demo: (
      <div className="flex flex-col gap-4">
        <p className="text-sm font-semibold text-mute">쓰는 AI 도구에 붙여 넣기</p>
        <div className="border border-line bg-white p-5 text-[15px] leading-relaxed text-ink">{connectPrompt("A1B2C3")}</div>
        <div className="flex items-center gap-3 border border-accent bg-accent-tint px-5 py-4">
          <span className="flex size-6 items-center justify-center rounded-full bg-accent text-sm font-bold text-white" aria-hidden>
            ✓
          </span>
          <p className="font-semibold text-accent-deep">AI Kit이 연결됐어요. 도구 {SAMPLE.length}가지가 적용됐어요.</p>
        </div>
      </div>
    ),
  },
];

// Chapter "작동 방식" (#how): the three steps, each with what the user sees.
export function HowContent() {
  return (
    <div className="flex flex-col gap-8">
      <h3 className="text-3xl font-bold tracking-[-0.02em] md:text-[40px]">3단계면 연결돼요</h3>
      <ol className="flex flex-col gap-12">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex flex-col gap-5 border-t border-line pt-8">
            <div className="flex items-start gap-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent font-bold text-white">{i + 1}</span>
              <div className="flex flex-col gap-1">
                <p className="text-[22px] font-bold">{s.title}</p>
                <p className="text-[17px] leading-relaxed text-mute">{s.desc}</p>
              </div>
            </div>
            <div className="border border-line bg-bg-alt p-6 md:p-8">{s.demo}</div>
          </li>
        ))}
      </ol>
    </div>
  );
}
