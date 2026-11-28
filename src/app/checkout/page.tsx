import { TopBar } from "@/components/top-bar";
import { Check } from "@/components/ui";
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
    answers.stack === "unsure" ? `스택 추천받기 → ${kit.stackLabel}` : kit.stackLabel,
    optionTitle("env", answers.env),
  ].filter(Boolean);

  return (
    <div className="flex flex-1 flex-col">
      <TopBar label="완료" progress={1} />
      <CheckoutForm kitTitle={kit.title}>
        <div className="flex flex-col gap-3.5">
          <p className="font-mono text-sm font-bold tracking-[0.06em]">YOUR KIT IS READY</p>
          <h1 className="text-3xl font-bold tracking-[-0.02em] md:text-[40px]">{kit.title}가 준비됐어요</h1>
          <ul className="flex flex-wrap gap-2">
            {chips.map((c) => (
              <li key={c} className="rounded-full border border-line bg-surface-2 px-3 py-1.5 text-[13px] font-medium text-mute">
                {c}
              </li>
            ))}
          </ul>
        </div>

        <section className="flex flex-col gap-5 rounded-[20px] border border-line bg-surface p-7">
          <h2 className="text-[19px] font-bold">포함된 구성 · {kit.items.length}개</h2>
          <ul className="flex flex-col gap-4">
            {kit.items.map((it) => (
              <li key={it.name} className="flex flex-wrap items-center gap-3.5">
                <Check />
                <span className="font-mono text-[15px] font-medium">{it.name}</span>
                <span className="rounded-md bg-surface-2 px-2 py-0.5 text-xs font-medium text-[#7C3AED]">{it.kind}</span>
                <span className="ml-auto text-sm text-mute">{it.desc}</span>
              </li>
            ))}
          </ul>
        </section>
      </CheckoutForm>
    </div>
  );
}
