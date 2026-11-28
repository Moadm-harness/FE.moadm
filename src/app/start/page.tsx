"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { TopBar } from "@/components/top-bar";
import { Button, Check } from "@/components/ui";
import { QUESTIONS, type Answers } from "@/lib/quiz";

export default function StartPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const q = QUESTIONS[step];
  const last = step === QUESTIONS.length - 1;
  const selected = answers[q.key];

  function next() {
    if (!selected) return;
    if (last) router.push(`/checkout?${new URLSearchParams(answers)}`);
    else setStep(step + 1);
  }

  return (
    <div className="flex flex-1 flex-col">
      <TopBar step={step + 1} total={QUESTIONS.length} label={`질문 ${QUESTIONS.length}개 중 ${step + 1}번째`} />
      <main className="mx-auto flex w-full max-w-[720px] flex-col gap-10 px-6 pt-14 pb-24 md:pt-20">
        <div className="flex flex-col gap-4">
          <p className="text-[15px] font-medium text-steel">
            {step + 1} / {QUESTIONS.length}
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
                  onChange={() => setAnswers({ ...answers, [q.key]: o.id })}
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
            <Button variant="ghost" onClick={() => setStep(step - 1)}>
              이전
            </Button>
          )}
          <Button onClick={next} disabled={!selected} className="min-w-32">
            {last ? "내 키트 보기" : "다음"}
          </Button>
        </div>
      </main>
    </div>
  );
}
