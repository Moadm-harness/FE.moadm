import Link from "next/link";
import { redirect } from "next/navigation";
import { TopBar } from "@/components/top-bar";
import { firstUnanswered, flowQuery, optionTitle, parseAnswers, parsePlan, recommendKit, visibleQuestions } from "@/lib/quiz";
import { CheckoutForm } from "./checkout-form";

// Page depends entirely on the quiz answers in the URL, so render it per request.
export const instant = false;

export default async function CheckoutPage({ searchParams }: PageProps<"/checkout">) {
  const sp = await searchParams;
  const answers = parseAnswers(sp);
  const plan = parsePlan(sp.plan);

  // Arriving without a finished quiz (direct link, edited URL): resume the quiz at the first missing answer.
  const total = visibleQuestions(answers).length;
  const missing = firstUnanswered(answers);
  if (missing < total) redirect(`/start?${flowQuery(answers, plan, missing)}`);

  const kit = recommendKit(answers);
  const chips = [optionTitle("tool", answers.tool), optionTitle("goal", answers.goal), optionTitle("level", answers.level)].filter(
    Boolean,
  );

  return (
    <div className="flex flex-1 flex-col">
      <TopBar step={total} total={total} label="AI Kit 만들기 완료" />
      <CheckoutForm kitTitle={kit.title} initialPlan={plan} initialYearly={sp.billing === "yearly"} answersQuery={flowQuery(answers)}>
        <div className="flex flex-col gap-5">
          <p className="text-[15px] font-medium text-steel">추천 결과</p>
          <h1 className="font-display text-[34px] leading-[1.2] md:text-[46px]">{kit.title}</h1>
          <div className="flex flex-wrap items-center gap-2.5">
            <ul className="flex flex-wrap gap-2.5" aria-label="내 답변">
              {chips.map((c) => (
                <li key={c} className=" border border-edge bg-cap px-3 py-1.5 text-sm font-medium">
                  {c}
                </li>
              ))}
            </ul>
            <Link
              href={`/start?${flowQuery(answers, plan, 0)}`}
              className="px-1 text-sm font-medium text-steel underline underline-offset-4 hover:text-ink"
            >
              다시 답하기
            </Link>
          </div>
        </div>

        <section className="flex flex-col gap-2 border border-line bg-cap p-7 md:p-8">
          <h2 className="text-lg font-semibold">구성 {kit.items.length}가지</h2>
          <p className="pb-3 text-sm text-graphite">설치할 파일은 없어요. 결제 후 받는 문장 하나로 연결되고, 업데이트도 자동이에요.</p>
          <ul className="flex flex-col">
            {kit.items.map((it) => (
              <li key={it.name} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t border-edge py-3.5 first:border-t-0">
                <span className="text-[16px] font-semibold">{it.name}</span>
                <span className="text-xs text-steel">{it.group}</span>
                <span className="ml-auto text-[15px] text-graphite">{it.desc}</span>
              </li>
            ))}
          </ul>
        </section>
      </CheckoutForm>
    </div>
  );
}
