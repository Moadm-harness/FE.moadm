"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui";
import { PLANS, priceFor, won, type PlanId } from "@/lib/quiz";

const METHODS = ["신용·체크카드", "카카오페이", "토스페이", "네이버페이"] as const;

const panel = "flex flex-col gap-5 border border-line bg-cap p-7 md:p-8";
const keyFocus = "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-ink";

export function CheckoutForm({
  kitTitle,
  initialPlan,
  answersQuery,
  children,
}: {
  kitTitle: string;
  initialPlan?: PlanId;
  /** Quiz answers as a query string, carried to the complete page. */
  answersQuery: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const [plan, setPlan] = useState<PlanId>(initialPlan ?? "pro");
  const formRef = useRef<HTMLFormElement>(null);
  const summaryRef = useRef<HTMLElement>(null);
  const agreeRef = useRef<HTMLInputElement>(null);
  const [yearly, setYearly] = useState(false);
  const [method, setMethod] = useState<(typeof METHODS)[number]>(METHODS[0]);
  const [agreed, setAgreed] = useState(false);
  const [paying, setPaying] = useState(false);

  const price = priceFor(plan, yearly);
  const unit = yearly ? "매년" : "매월";

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!agreed || paying) return;
    setPaying(true);
    // shortcut: no PG integration yet, so this goes straight to the complete page.
    // Wire the PG widget (e.g. Toss Payments) here with `method`, and redirect only after the server confirms.
    const q = new URLSearchParams(answersQuery);
    q.set("plan", plan);
    if (yearly) q.set("billing", "yearly");
    router.push(`/checkout/complete?${q}`);
  }

  // Mobile bar: pay right away if terms are accepted, otherwise bring the user to the consent checkbox.
  function mobilePay() {
    if (agreed) {
      formRef.current?.requestSubmit();
      summaryRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      return;
    }
    summaryRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    agreeRef.current?.focus({ preventScroll: true });
  }

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      className="mx-auto grid w-full max-w-[1200px] items-start gap-8 px-6 pt-10 pb-36 lg:grid-cols-[1fr_420px] lg:gap-12 lg:pt-16 lg:pb-24"
    >
      <div className="flex flex-col gap-8">
        {children}

        <fieldset className={panel}>
          <legend className="sr-only">플랜</legend>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-lg font-semibold" aria-hidden>
              플랜
            </h2>
            <div className="flex bg-paper p-1" role="group" aria-label="결제 주기">
              {[false, true].map((y) => (
                <button
                  key={String(y)}
                  type="button"
                  aria-pressed={yearly === y}
                  onClick={() => setYearly(y)}
                  className={` px-4 py-2 text-sm font-medium transition-colors ${yearly === y ? "bg-cap text-ink" : "text-steel"}`}
                >
                  {y ? "연간 (2개월 무료)" : "월간"}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {(Object.keys(PLANS) as PlanId[]).map((id) => (
              <label key={id} data-on={plan === id} className={`key flex cursor-pointer flex-col gap-3 p-5 ${keyFocus}`}>
                <input type="radio" name="plan" className="sr-only" checked={plan === id} onChange={() => setPlan(id)} />
                <span className="flex items-center justify-between">
                  <span className="text-[17px] font-semibold">{PLANS[id].name}</span>
                  {id === "pro" && <span className="text-xs text-steel">인기</span>}
                </span>
                <span className="font-display text-[26px] leading-none">
                  {won(priceFor(id, yearly))}
                  <span className="ml-1.5 font-sans text-sm text-steel">{yearly ? "매년" : "매월"}</span>
                </span>
                <span className="text-sm text-graphite">{PLANS[id].desc}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className={panel}>
          <legend className="sr-only">결제 수단</legend>
          <h2 className="text-lg font-semibold" aria-hidden>
            결제 수단
          </h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {METHODS.map((m) => (
              <label
                key={m}
                data-on={method === m}
                className={`key cursor-pointer py-3.5 text-center text-[15px] font-medium ${keyFocus}`}
              >
                <input type="radio" name="method" className="sr-only" checked={method === m} onChange={() => setMethod(m)} />
                {m}
              </label>
            ))}
          </div>
          {/* Card numbers are entered only inside the PG's secure window, never in our own inputs. */}
          <p className="text-[15px] text-graphite">
            {method === METHODS[0]
              ? "카드 정보는 다음 단계의 결제창에서 입력해요."
              : `다음 단계에서 ${method} 결제창이 열려요.`}
          </p>
        </fieldset>
      </div>

      <aside
        ref={summaryRef}
        className="flex scroll-mb-32 flex-col gap-6 bg-[#1b5e42] p-7 text-white md:p-8 lg:sticky lg:top-6"
      >
        <h2 className="text-lg font-semibold">주문 요약</h2>
        <dl className="flex flex-col gap-3.5 text-[15px]">
          <Row label={`${PLANS[plan].name} 플랜`} value={`${won(price)} ${unit}`} />
          <Row label={kitTitle} value="포함" />
          <Row label="7일 무료 체험" value={`−${won(price)}`} />
        </dl>
        <div className="flex items-end justify-between border-t border-white/15 pt-5">
          <span className="font-medium">오늘 결제 금액</span>
          <span className="font-display text-[40px] leading-none">₩0</span>
        </div>
        <p className="text-sm leading-relaxed text-white/70">
          무료 체험이 끝나면 {unit} {won(price)}이 결제돼요. 체험 중에 해지하면 요금은 나가지 않아요.
        </p>
        <label className="flex cursor-pointer items-start gap-3 text-sm">
          <input
            ref={agreeRef}
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 size-[18px] shrink-0 accent-white"
            required
          />
          [필수] 이용약관 및 정기결제 동의
        </label>
        <Button type="submit" variant="ghost" disabled={!agreed || paying} className="w-full">
          {paying ? "처리 중…" : "7일 무료로 시작하기"}
        </Button>
      </aside>

      <div className="fixed inset-x-0 bottom-0 z-10 flex items-center gap-4 border-t border-edge bg-cap px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] lg:hidden">
        <div className="flex flex-col leading-tight">
          <span className="text-sm text-steel">오늘 결제</span>
          <span className="font-display text-xl">₩0</span>
        </div>
        <Button type="button" onClick={mobilePay} className="flex-1">
          {agreed ? "7일 무료로 시작하기" : "약관에 동의하고 시작하기"}
        </Button>
      </div>
    </form>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-white/70">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
