"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui";
import { PLANS, priceFor, won, type PlanId } from "@/lib/quiz";

const METHODS = ["신용·체크카드", "카카오페이", "토스페이", "네이버페이"] as const;

const card = "flex flex-col gap-5 rounded-[20px] border border-line bg-surface p-7";
const pick = (on: boolean) =>
  on ? "border-2 border-accent bg-accent-tint" : "border border-line bg-white hover:border-dim";

export function CheckoutForm({ kitTitle, children }: { kitTitle: string; children: ReactNode }) {
  const [plan, setPlan] = useState<PlanId>("pro");
  const [yearly, setYearly] = useState(false);
  const [method, setMethod] = useState<(typeof METHODS)[number]>(METHODS[0]);
  const [agreed, setAgreed] = useState(false);
  const [notice, setNotice] = useState("");

  const price = priceFor(plan, yearly);
  const period = yearly ? "연간" : "월간";

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!agreed) return;
    // shortcut: no PG integration yet; wire Toss Payments (or similar) widget here and confirm on the server.
    setNotice(`${PLANS[plan].name} ${period} · ${method} — 결제 연동은 준비 중이에요.`);
  }

  return (
    <form
      onSubmit={submit}
      className="mx-auto grid w-full max-w-[1200px] items-start gap-10 px-6 pt-12 pb-24 lg:grid-cols-[1fr_440px] lg:pt-[72px]"
    >
      <div className="flex flex-col gap-7">
        {children}

        <fieldset className={card}>
          <legend className="sr-only">플랜 선택</legend>
          <h2 className="text-[19px] font-bold" aria-hidden>
            플랜 선택
          </h2>
          <div className="flex w-fit gap-1 rounded-xl bg-white p-1" role="group" aria-label="결제 주기">
            {[false, true].map((y) => (
              <button
                key={String(y)}
                type="button"
                aria-pressed={yearly === y}
                onClick={() => setYearly(y)}
                className={`rounded-[9px] px-5 py-2.5 text-sm ${yearly === y ? "bg-surface-2 font-bold" : "font-medium text-dim"}`}
              >
                {y ? "연간 · 2개월 무료" : "월간"}
              </button>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {(Object.keys(PLANS) as PlanId[]).map((id) => (
              <label
                key={id}
                className={`flex cursor-pointer flex-col gap-2 rounded-[14px] p-5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${pick(plan === id)}`}
              >
                <input type="radio" name="plan" className="sr-only" checked={plan === id} onChange={() => setPlan(id)} />
                <span className="flex items-center gap-2 text-[17px] font-bold">
                  {PLANS[id].name}
                  {id === "pro" && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] text-white">추천</span>}
                </span>
                <span className="font-mono text-[22px] font-bold">
                  {won(priceFor(id, yearly))} / {yearly ? "년" : "월"}
                </span>
                <span className="text-[13px] text-mute">{PLANS[id].desc}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className={card}>
          <legend className="sr-only">결제 수단</legend>
          <h2 className="text-[19px] font-bold" aria-hidden>
            결제 수단
          </h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {METHODS.map((m) => (
              <label
                key={m}
                className={`cursor-pointer rounded-xl py-3.5 text-center text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${pick(method === m)} ${method === m ? "font-bold" : "font-medium text-mute"}`}
              >
                <input type="radio" name="method" className="sr-only" checked={method === m} onChange={() => setMethod(m)} />
                {m}
              </label>
            ))}
          </div>
          {method === METHODS[0] ? (
            // Visual placeholder only: real card entry must happen inside the PG widget, never in our own inputs.
            <p className="rounded-[10px] border border-dashed border-line bg-white px-4 py-6 text-center text-sm text-dim">
              카드 정보는 결제 단계에서 PG사 보안 창으로 입력해요.
            </p>
          ) : (
            <p className="text-sm text-mute">{method} 결제 창으로 이동해 승인하면 바로 시작돼요.</p>
          )}
        </fieldset>
      </div>

      <aside className="flex flex-col gap-5 rounded-3xl border border-accent bg-surface p-8 lg:sticky lg:top-6">
        <h2 className="text-xl font-bold">주문 요약</h2>
        <dl className="flex flex-col gap-4 text-[15px]">
          <Row label={`${PLANS[plan].name} 플랜 · ${period}`} value={won(price)} />
          <Row label={kitTitle} value="포함" />
          <Row label="7일 무료 체험" value={`−${won(price)}`} />
        </dl>
        <hr className="border-line" />
        <div className="flex items-center justify-between">
          <span className="text-[17px] font-bold">오늘 결제 금액</span>
          <span className="font-mono text-[28px] font-bold">₩0</span>
        </div>
        <p className="text-[13px] leading-relaxed text-mute">
          7일 뒤부터 {yearly ? "매년" : "매월"} {won(price)}이 자동 결제돼요.
          <br />
          체험 기간 중 해지하면 요금이 청구되지 않아요.
        </p>
        <label className="flex cursor-pointer items-center gap-2.5 text-[13px]">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="size-5 accent-accent"
            required
          />
          [필수] 이용약관 및 정기결제에 동의합니다
        </label>
        <Button type="submit" disabled={!agreed} className="w-full">
          7일 무료로 시작하기
        </Button>
        {notice && (
          <p role="status" className="rounded-lg bg-surface-2 px-3 py-2 text-center text-[13px]">
            {notice}
          </p>
        )}
        <p className="text-center text-xs text-dim">결제 정보는 PG사에서 암호화되어 처리돼요</p>
      </aside>
    </form>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-mute">{label}</dt>
      <dd className="font-mono font-medium">{value}</dd>
    </div>
  );
}
