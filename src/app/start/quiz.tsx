"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useRequireLogin } from "@/components/require-login";
import { TopBar } from "@/components/top-bar";
import { ButtonLink, Button, Check } from "@/components/ui";
import { errorMessage, loadSurvey } from "@/lib/api";
import { flowHref, toggleOption } from "@/lib/kit-flow";
import { parsePlan, type PlanId } from "@/lib/quiz";
import { parseAnswers, resolveStep, visibleQuestions, type Answers, type SearchParams, type Survey } from "@/lib/survey";

// Questions come from GET /v1/survey (API-03), which needs a login.
export function Quiz({ sp }: { sp: SearchParams }) {
  const session = useRequireLogin();
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (session) loadSurvey().then(setSurvey, (e) => setError(errorMessage(e)));
  }, [session]);

  if (error)
    return (
      <p role="alert" className="mx-auto max-w-[720px] px-6 py-20 text-[17px]">
        {error}
      </p>
    );
  if (!survey) return <p className="mx-auto max-w-[720px] px-6 py-20 text-steel">불러오는 중…</p>;

  const answers = parseAnswers(survey, sp);
  const step = resolveStep(survey, sp.step, answers);
  const kit = typeof sp.kit === "string" ? sp.kit : undefined;
  // key resets the local selection when the step changes.
  return <QuizStep key={step} survey={survey} answers={answers} step={step} plan={parsePlan(sp.plan)} kit={kit} />;
}

// Step and answers live in the URL, so refresh keeps progress and browser back goes to the previous question.
function QuizStep({ survey, answers, step, plan, kit }: { survey: Survey; answers: Answers; step: number; plan?: PlanId; kit?: string }) {
  const router = useRouter();
  // Branching only looks at earlier answers, so the current question is stable while picking.
  const q = visibleQuestions(survey, answers)[step];
  const [selected, setSelected] = useState<string[]>(answers[q.id] ?? []);
  // parseAnswers drops answers of questions this choice hides (the API rejects them as "hidden").
  const withThis = (ids: string[]) => parseAnswers(survey, { ...answers, [q.id]: ids });
  const total = visibleQuestions(survey, withThis(selected)).length;
  const last = step === total - 1;
  const canNext = !q.required || selected.length > 0;

  function pick(id: string) {
    const ids = toggleOption(q, selected, id);
    setSelected(ids);
    // replace, not push: picking an option shouldn't add a history entry, but should survive a refresh.
    router.replace(flowHref("/start", withThis(ids), { plan, kit, step }), { scroll: false });
  }

  function next() {
    if (!canNext) return;
    const a = withThis(selected);
    router.push(last ? flowHref("/checkout", a, { plan, kit }) : flowHref("/start", a, { plan, kit, step: step + 1 }));
  }

  const multi = q.type === "multi";
  return (
    <div className="flex flex-1 flex-col">
      <TopBar step={step + 1} total={total} label={`질문 ${total}개 중 ${step + 1}번째`} />
      <main className="mx-auto flex w-full max-w-[720px] flex-col gap-10 px-6 pt-14 pb-24 md:pt-20">
        <div className="flex flex-col gap-4">
          <p className="text-[15px] font-medium text-steel">
            {kit ? "AI Kit 다시 답하기" : "나만의 AI Kit 만들기"} · {step + 1} / {total}
          </p>
          <h1 className="font-display text-[34px] leading-[1.2] md:text-[46px]">{q.text}</h1>
          {(q.help || multi) && <p className="text-[17px] text-graphite">{q.help ?? "여러 개를 골라도 돼요."}</p>}
        </div>

        <fieldset className="grid gap-5 sm:grid-cols-2">
          <legend className="sr-only">{q.text}</legend>
          {q.options.map((o) => {
            const on = selected.includes(o.id);
            return (
              <label
                key={o.id}
                data-on={on}
                className="key relative flex cursor-pointer items-start gap-4 p-5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-ink"
              >
                <input
                  type={multi ? "checkbox" : "radio"}
                  name={q.id}
                  value={o.id}
                  checked={on}
                  onChange={() => pick(o.id)}
                  className="sr-only"
                />
                <span className="flex flex-1 flex-col gap-1.5">
                  <span className="text-[19px] font-semibold">{o.label}</span>
                  {o.description && <span className="text-[15px] leading-relaxed text-graphite">{o.description}</span>}
                </span>
                <span
                  className={`mt-0.5 flex size-6 shrink-0 items-center justify-center ${multi ? "" : "rounded-full"} transition-colors ${on ? "bg-accent text-white" : "border border-edge text-transparent"}`}
                  aria-hidden
                >
                  <Check className="size-3.5" />
                </span>
              </label>
            );
          })}
        </fieldset>

        <div className="flex items-center justify-between pt-2">
          {step === 0 ? (
            <Link href={kit ? "/my" : "/"} className="text-[15px] font-medium text-steel hover:text-ink">
              {kit ? "내 AI Kit으로" : "홈으로"}
            </Link>
          ) : (
            <ButtonLink variant="ghost" href={flowHref("/start", answers, { plan, kit, step: step - 1 })}>
              이전
            </ButtonLink>
          )}
          <Button onClick={next} disabled={!canNext} className="min-w-32">
            {last ? "결과 보기" : "다음"}
          </Button>
        </div>
      </main>
    </div>
  );
}
