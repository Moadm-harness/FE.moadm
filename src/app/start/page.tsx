"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { TopBar } from "@/components/top-bar";
import { Button } from "@/components/ui";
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
      <TopBar label={`${step + 1} / ${QUESTIONS.length}`} progress={(step + 1) / QUESTIONS.length} />
      <main className="mx-auto flex w-full max-w-[704px] flex-col gap-10 px-6 pt-16 pb-24 md:pt-24">
        <div className="flex flex-col gap-3.5">
          <p className="font-mono text-sm font-bold tracking-[0.06em]">
            STEP {step + 1} · {q.tag}
          </p>
          <h1 className="text-3xl font-bold tracking-[-0.02em] md:text-[44px]">{q.title}</h1>
          <p className="text-[17px] text-mute">{q.help}</p>
        </div>

        <fieldset className="grid gap-6 sm:grid-cols-2">
          <legend className="sr-only">{q.title}</legend>
          {q.options.map((o) => {
            const on = selected === o.id;
            return (
              <label
                key={o.id}
                className={`flex cursor-pointer flex-col gap-3.5 rounded-2xl p-6 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${
                  on ? "border-2 border-accent bg-accent-tint" : "border border-line bg-surface hover:border-dim"
                }`}
              >
                <input
                  type="radio"
                  name={q.key}
                  value={o.id}
                  checked={on}
                  onChange={() => setAnswers({ ...answers, [q.key]: o.id })}
                  className="sr-only"
                />
                <span className="flex items-center justify-between">
                  <span
                    className={`flex size-11 items-center justify-center rounded-[10px] font-mono text-[15px] font-bold ${
                      on ? "bg-accent text-white" : "bg-surface-2"
                    }`}
                    aria-hidden
                  >
                    {o.glyph}
                  </span>
                  <span
                    className={`size-[22px] rounded-full border-2 ${on ? "border-accent bg-accent" : "border-[#C4C4CC]"}`}
                    aria-hidden
                  />
                </span>
                <span className="text-[19px] font-bold">{o.title}</span>
                <span className="text-sm leading-relaxed text-mute">{o.desc}</span>
              </label>
            );
          })}
        </fieldset>

        <div className="flex items-center justify-between">
          {step === 0 ? (
            <Link href="/" className="text-[15px] font-medium text-dim hover:text-ink">
              ← 랜딩으로
            </Link>
          ) : (
            <Button variant="ghost" onClick={() => setStep(step - 1)}>
              ← 이전
            </Button>
          )}
          <Button onClick={next} disabled={!selected}>
            {last ? "내 맞춤 키트 보기 →" : "다음 →"}
          </Button>
        </div>
      </main>
    </div>
  );
}
