"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { TopBar } from "@/components/top-bar";
import { ButtonLink, Button, Check } from "@/components/ui";
import { flowQuery, visibleQuestions, type Answers, type PlanId } from "@/lib/quiz";

// Step and answers live in the URL, so refresh keeps progress and browser back goes to the previous question.
export function Quiz({ step, answers, plan }: { step: number; answers: Answers; plan?: PlanId }) {
  const router = useRouter();
  // Branching only looks at earlier answers, so the current question is stable while picking.
  const q = visibleQuestions(answers)[step];
  const [selected, setSelected] = useState(answers[q.key]);
  // The total can change with this answer (e.g. a goal without screens skips the screen question).
  const total = visibleQuestions(selected ? { ...answers, [q.key]: selected } : answers).length;
  const last = step === total - 1;

  function pick(id: string) {
    setSelected(id);
    // replace, not push: picking an option shouldn't add a history entry, but should survive a refresh.
    router.replace(`/start?${flowQuery({ ...answers, [q.key]: id }, plan, step)}`, { scroll: false });
  }

  function next() {
    if (!selected) return;
    const a = { ...answers, [q.key]: selected };
    router.push(last ? `/checkout?${flowQuery(a, plan)}` : `/start?${flowQuery(a, plan, step + 1)}`);
  }

  return (
    <div className="flex flex-1 flex-col">
      <TopBar step={step + 1} total={total} label={`질문 ${total}개 중 ${step + 1}번째`} />
      <main className="mx-auto flex w-full max-w-[720px] flex-col gap-10 px-6 pt-14 pb-24 md:pt-20">
        <div className="flex flex-col gap-4">
          <p className="text-[15px] font-medium text-steel">
            나만의 AI Kit 만들기 · {step + 1} / {total}
          </p>
          <h1 className="font-display text-[34px] leading-[1.2] md:text-[46px]">{q.title}</h1>
          <p className="text-[17px] text-graphite">{q.help}</p>
        </div>

        <fieldset className="grid gap-5 sm:grid-cols-2">
          <legend className="sr-only">{q.title}</legend>
          {q.options.map((o) => {
            const on = selected === o.id;
            return (
              <label
                key={o.id}
                data-on={on}
                className="key relative flex cursor-pointer flex-col gap-6 p-5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-ink"
              >
                <input
                  type="radio"
                  name={q.key}
                  value={o.id}
                  checked={on}
                  onChange={() => pick(o.id)}
                  className="sr-only"
                />
                <span className="flex items-start justify-between">
                  <span className="font-mono text-sm text-steel" aria-hidden>
                    {o.glyph}
                  </span>
                  <span
                    className={`flex size-6 items-center justify-center rounded-full transition-colors ${on ? "bg-accent text-white" : "border border-edge text-transparent"}`}
                    aria-hidden
                  >
                    <Check className="size-3.5" />
                  </span>
                </span>
                <span className="flex flex-col gap-1.5">
                  <span className="text-[19px] font-semibold">{o.title}</span>
                  <span className="text-[15px] leading-relaxed text-graphite">{o.desc}</span>
                </span>
              </label>
            );
          })}
        </fieldset>

        <div className="flex items-center justify-between pt-2">
          {step === 0 ? (
            <Link href="/" className="text-[15px] font-medium text-steel hover:text-ink">
              처음 화면으로
            </Link>
          ) : (
            <ButtonLink variant="ghost" href={`/start?${flowQuery(answers, plan, step - 1)}`}>
              이전
            </ButtonLink>
          )}
          <Button onClick={next} disabled={!selected} className="min-w-32">
            {last ? "내 AI Kit 보기" : "다음"}
          </Button>
        </div>
      </main>
    </div>
  );
}
