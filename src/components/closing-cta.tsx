import { ButtonLink } from "@/components/landing-ui";

// Two bands of tool and piece names drifting in opposite directions under the closing call to action.
const ROW_A = ["Claude", "Codex", "Gemini", "Grok", "Cursor", "GitHub", "Figma", "Supabase", "Vercel", "Notion"];
const ROW_B = ["계획 먼저", "스스로 리뷰", "화면 품질", "차단 규칙", "키 보관", "서비스 연결", "최신 문서", "쉬운 설명", "직접 눌러 보기"];
const TONES = [
  ["#1b5e42", "#ffffff"],
  ["#d4f56b", "#171719"],
  ["#0f7a50", "#ffffff"],
  ["#2ee6a8", "#171719"],
  ["#1e3b2e", "#ffffff"],
];
const SHAPES = ["rounded-full", "rotate-45 rounded-[6px]", "rounded-[14px]"];

function Band({ words, reverse }: { words: readonly string[]; reverse?: boolean }) {
  const items = words.flatMap((w, i) => [
    { key: `w${i}`, word: w, tone: TONES[i % TONES.length] },
    { key: `s${i}`, shape: SHAPES[i % SHAPES.length], tone: TONES[(i + 2) % TONES.length] },
  ]);
  const run = (copy: number) =>
    items.map((it) =>
      "word" in it ? (
        <span
          key={`${copy}${it.key}`}
          className="shrink-0 rounded-full px-6 py-3 text-xl font-bold whitespace-nowrap md:px-8 md:text-[28px]"
          style={{ background: it.tone[0], color: it.tone[1] }}
        >
          {it.word}
        </span>
      ) : (
        <span key={`${copy}${it.key}`} className={`size-12 shrink-0 md:size-14 ${it.shape}`} style={{ background: it.tone[0] }} />
      ),
    );
  // The content is doubled so the loop can shift by exactly half without a visible seam.
  return (
    <div className="flex w-max items-center gap-4 marquee" style={reverse ? { animationDirection: "reverse" } : undefined}>
      {run(0)}
      {run(1)}
    </div>
  );
}

export function ClosingCta() {
  return (
    <section className="flex flex-col items-center gap-14 overflow-hidden border-t border-line py-24 text-center lg:py-[120px]">
      <div className="flex flex-col items-center gap-6 px-6">
        <h2 className="text-4xl font-bold tracking-[-0.03em] md:text-[56px]">지금 바로 만들어 보세요</h2>
        <p className="text-lg text-mute md:text-[19px]">가입하지 않아도 시작할 수 있어요.</p>
        <ButtonLink href="/start">나만의 AI Kit 만들기</ButtonLink>
      </div>
      <div className="flex w-full flex-col gap-4" aria-hidden>
        <Band words={ROW_A} />
        <Band words={ROW_B} reverse />
      </div>
    </section>
  );
}
