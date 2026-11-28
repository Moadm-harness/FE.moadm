import { TopBar } from "@/components/top-bar";
import { QUESTIONS, optionTitle, recommendKit, type Answers } from "@/lib/quiz";
import { CheckoutForm } from "./checkout-form";

// Page depends entirely on the quiz answers in the URL, so render it per request.
export const instant = false;

export default async function CheckoutPage({ searchParams }: PageProps<"/checkout">) {
  const sp = await searchParams;
  const answers: Answers = {};
  for (const { key } of QUESTIONS) {
    const v = sp[key];
    if (typeof v === "string") answers[key] = v;
  }
  const kit = recommendKit(answers);

  const chips = [
    optionTitle("goal", answers.goal),
    optionTitle("level", answers.level),
    answers.stack === "unsure" ? `추천 스택: ${kit.stackLabel}` : kit.stackLabel,
    optionTitle("env", answers.env),
  ].filter(Boolean);

  return (
    <div className="flex flex-1 flex-col">
      <TopBar step={QUESTIONS.length} total={QUESTIONS.length} label="진단 완료" />
      <CheckoutForm kitTitle={kit.title}>
        <div className="flex flex-col gap-5">
          <h1 className="font-display text-[34px] leading-[1.2] md:text-[46px]">{kit.title}가 준비됐어요</h1>
          <ul className="flex flex-wrap gap-2.5" aria-label="내 답변">
            {chips.map((c) => (
              <li key={c} className="rounded-[10px] border border-edge bg-cap px-3 py-1.5 text-sm font-medium">
                {c}
              </li>
            ))}
          </ul>
        </div>

        <section className="flex flex-col gap-2 rounded-[28px] bg-cap p-7 md:p-8">
          <h2 className="pb-3 text-lg font-semibold">키트에 들어 있는 {kit.items.length}가지</h2>
          <ul className="flex flex-col">
            {kit.items.map((it) => (
              <li key={it.name} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t border-edge py-3.5 first:border-t-0">
                <span className="font-mono text-[15px] font-medium">{it.name}</span>
                <span className="text-xs text-steel">{it.kind}</span>
                <span className="ml-auto text-[15px] text-graphite">{it.desc}</span>
              </li>
            ))}
          </ul>
        </section>
      </CheckoutForm>
    </div>
  );
}
